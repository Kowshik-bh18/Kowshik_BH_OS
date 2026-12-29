from unittest.mock import Mock, patch

import requests
from django.contrib.auth import get_user_model
from django.test import SimpleTestCase, TestCase, override_settings
from rest_framework.test import APIClient

from .ai_agent import NEXT_CERTIFICATION_GOAL, PortfolioAgent
from .llm import LLMConfigurationError, LLMProviderError, generate_response
from .models import AgentExecution, Certification, Notification, Profile, Project
from .slack import SlackConfigurationError, send_notification


class CertificationPortfolioTests(TestCase):
    def setUp(self):
        Certification.objects.create(
            name='Certified Kubernetes Administrator (CKA)',
            issuer='The Linux Foundation',
            credential_url='https://www.credly.com/badges/cka',
            badge_image_url='https://images.credly.com/cka.png',
            focus_areas='Cluster administration and troubleshooting',
        )

    def test_certification_questions_use_verified_evidence(self):
        agent = PortfolioAgent()

        persona, intent = agent.classify('Show me my CKA credential')
        answer = agent.answer('', persona, intent, [])

        self.assertEqual(intent, 'certifications')
        self.assertIn('https://www.credly.com/badges/cka', answer)
        self.assertIn(NEXT_CERTIFICATION_GOAL, answer)

    def test_ai_context_includes_credential_links_and_next_goal(self):
        system_message = PortfolioAgent().build_messages(
            'Tell me about my certifications', 'developer', 'certifications', [], []
        )[0]['content']

        self.assertIn('https://www.credly.com/badges/cka', system_message)
        self.assertIn('Cluster administration and troubleshooting', system_message)
        self.assertIn(NEXT_CERTIFICATION_GOAL, system_message)


class AgentSlackMetricsTests(TestCase):
    @patch('portfolio.views.send_notification', return_value=1)
    @patch(
        'portfolio.views.PortfolioAgent.run',
        return_value=('developer', 'certifications', [], 'A grounded response.'),
    )
    def test_chat_sends_private_topic_metrics_and_tracks_turns(self, _run, send):
        client = APIClient()
        session_key = 'slack-metrics-test'
        messages = [
            'I suggest adding a CKS security-learning path to the portfolio.',
            'Can you explain the CKA credential?',
        ]

        for message in messages:
            response = client.post(
                '/api/chat/',
                {'message': message, 'session_key': session_key},
                format='json',
            )
            self.assertEqual(response.status_code, 200)

        notifications = list(Notification.objects.filter(event='agent_interaction').order_by('id'))
        self.assertEqual(send.call_count, 2)
        self.assertEqual([item.payload['metrics']['turn'] for item in notifications], [1, 2])
        self.assertEqual(notifications[0].payload['metrics']['signal'], 'Visitor suggestion')
        self.assertIn('Kubernetes / certifications', notifications[0].payload['metrics']['topics'])
        self.assertNotIn(messages[0], str(notifications[0].payload))
        self.assertIn(':robot_face:', send.call_args_list[0].args[0]['text'])

    @patch('portfolio.views.send_notification', return_value=1)
    @patch('portfolio.ai_agent.generate_response', return_value='A grounded response.')
    def test_chat_stores_execution_trace_internally(self, _generate, _send):
        message = 'Tell me about Kubernetes'
        response = APIClient().post(
            '/api/chat/',
            {'message': message},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertNotIn('trace', response.data)
        execution = AgentExecution.objects.get()
        self.assertEqual(
            [step['stage'] for step in execution.stages],
            [
                'intent_classification',
                'portfolio_retrieval',
                'context_assembly',
                'response_generation',
            ],
        )
        self.assertEqual(execution.outcome, 'complete')
        self.assertNotIn(message, str(execution.stages))
        self.assertTrue(all(step['duration_ms'] >= 0 for step in execution.stages))

    @patch(
        'portfolio.ai_agent.generate_response',
        side_effect=LLMProviderError('provider failure detail'),
    )
    def test_failed_agent_trace_is_internal_only(self, _generate):
        Profile.objects.create(
            name='Kowshik B H',
            headline='Software Engineer',
            introduction='Cloud and AI engineering.',
            ai_personalization_context='KodeKloud has helped him learn Kubernetes.',
        )
        response = APIClient().post(
            '/api/chat/',
            {'message': 'Tell me about Kubernetes projects'},
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['ai_status'], 'fallback')
        self.assertIn('Kowshik’s Kubernetes background', response.data['answer'])
        self.assertNotIn('trace', response.data)
        execution = AgentExecution.objects.get()
        self.assertEqual(execution.outcome, 'fallback')
        self.assertEqual(execution.stages[-2]['status'], 'failed')
        self.assertEqual(execution.stages[-1]['status'], 'fallback')
        self.assertNotIn('provider failure detail', str(execution.stages))


class AgentExecutionTraceTests(TestCase):
    @patch('portfolio.ai_agent.generate_response', return_value='A focused tour.')
    def test_tour_retrieval_is_relevant_and_trace_contains_real_stages(self, _generate):
        kubernetes_project = Project.objects.create(
            name='Kubeagent',
            slug='kubeagent',
            description='A Kubernetes deployment agent.',
            technologies=['Go'],
            featured=True,
        )
        Project.objects.create(
            name='Photo Journal',
            slug='photo-journal',
            description='A personal photo gallery.',
            technologies=['Python'],
            featured=True,
        )
        message = 'Create a guided portfolio tour focused on Kubernetes operations.'
        agent = PortfolioAgent()

        persona, intent, projects, _answer = agent.run(message)

        self.assertEqual((persona, intent), ('developer', 'portfolio_tour'))
        self.assertEqual([project.id for project in projects], [kubernetes_project.id])
        self.assertEqual(
            [step['stage'] for step in agent.trace],
            [
                'intent_classification',
                'portfolio_retrieval',
                'context_assembly',
                'response_generation',
            ],
        )
        self.assertEqual(agent.trace[-1]['status'], 'complete')
        self.assertNotIn(message, str(agent.trace))

    @patch('portfolio.ai_agent.generate_response', return_value=None)
    def test_trace_identifies_the_verified_local_response_path(self, _generate):
        agent = PortfolioAgent()

        _persona, _intent, _projects, answer = agent.run('Tell me about my experience')

        self.assertIn('Computer Science graduate', answer)
        self.assertEqual(agent.trace[-1]['status'], 'fallback')
        self.assertIn('verified portfolio response path', agent.trace[-1]['detail'])

    @patch(
        'portfolio.ai_agent.generate_response',
        side_effect=LLMProviderError('provider failure detail'),
    )
    def test_trace_marks_provider_failure_without_copying_error_text(self, _generate):
        Profile.objects.create(
            name='Kowshik B H',
            headline='Software Engineer',
            introduction='Cloud and AI engineering.',
            ai_personalization_context='KodeKloud has helped him learn Kubernetes.',
        )
        agent = PortfolioAgent()

        _persona, _intent, _projects, answer = agent.run('Tell me about Kubernetes projects')

        self.assertIn('KodeKloud has helped him learn Kubernetes', answer)
        self.assertEqual(agent.trace[-2]['stage'], 'response_generation')
        self.assertEqual(agent.trace[-2]['status'], 'failed')
        self.assertEqual(agent.trace[-1]['stage'], 'verified_local_response')
        self.assertEqual(agent.response_mode, 'fallback')
        self.assertNotIn('provider failure detail', str(agent.trace))


class AgentPersonalizationTests(TestCase):
    def test_kubernetes_context_is_used_by_the_agent_but_not_public_profile_api(self):
        Profile.objects.create(
            name='Kowshik B H',
            headline='Software Engineer',
            introduction='Cloud and AI engineering.',
            ai_personalization_context='KodeKloud helped Kowshik learn Kubernetes.',
        )
        agent = PortfolioAgent()

        system_message = agent.build_messages(
            'How should I learn Kubernetes?',
            'developer',
            'technical',
            [],
            [],
        )[0]['content']
        public_profile = APIClient().get('/api/profile/').data['profile']

        self.assertEqual(
            agent.classify('What did KodeKloud help me learn?'),
            ('developer', 'technical'),
        )
        self.assertEqual(
            agent.classify('Tell me about Kubernetes projects'),
            ('developer', 'technical'),
        )
        self.assertIn('KodeKloud helped Kowshik learn Kubernetes.', system_message)
        self.assertIn('hands-on practice step', system_message)
        self.assertNotIn('ai_personalization_context', public_profile)


class AgentExecutionAdminTests(TestCase):
    def test_staff_can_view_execution_details_without_edit_permissions(self):
        user = get_user_model().objects.create_superuser(
            username='trace-admin',
            email='trace-admin@example.com',
            password='test-password',
        )
        execution = AgentExecution.objects.create(
            persona='developer',
            intent='technical',
            outcome='complete',
            stages=[{'stage': 'portfolio_retrieval', 'status': 'complete'}],
        )
        self.client.force_login(user)

        response = self.client.get(
            f'/admin/portfolio/agentexecution/{execution.pk}/change/'
        )

        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'portfolio_retrieval')
        self.assertIn('stages', response.context['adminform'].readonly_fields)


class GroqProviderTests(SimpleTestCase):
    @patch.dict('os.environ', {
        'LLM_PROVIDER': 'groq',
        'LLM_MODEL': 'openai/gpt-oss-20b',
        'LLM_API_KEY': 'test-secret',
    })
    @patch('portfolio.llm.requests.post')
    def test_sends_chat_to_groq_and_returns_assistant_content(self, post):
        response = Mock()
        response.json.return_value = {
            'choices': [{'message': {'content': 'A grounded answer.'}}]
        }
        post.return_value = response

        answer = generate_response([{'role': 'user', 'content': 'Tell me about projects.'}])

        self.assertEqual(answer, 'A grounded answer.')
        post.assert_called_once()
        args, kwargs = post.call_args
        self.assertEqual(args[0], 'https://api.groq.com/openai/v1/chat/completions')
        self.assertEqual(kwargs['headers']['Authorization'], 'Bearer test-secret')
        self.assertEqual(kwargs['json']['model'], 'openai/gpt-oss-20b')
        self.assertEqual(kwargs['json']['max_completion_tokens'], 900)

    @patch.dict('os.environ', {
        'LLM_PROVIDER': 'groq',
        'LLM_MODEL': 'openai/gpt-oss-20b',
        'LLM_API_KEY': 'test-secret',
    })
    @patch('portfolio.llm.requests.post')
    def test_classifies_rate_limits_without_exposing_provider_response(self, post):
        response = Mock()
        response.status_code = 429
        response.raise_for_status.side_effect = requests.HTTPError(
            response=response,
        )
        post.return_value = response

        with self.assertRaises(LLMProviderError) as raised:
            generate_response([{'role': 'user', 'content': 'Tell me about Kubernetes.'}])

        self.assertEqual(raised.exception.category, 'rate_limit')
        self.assertIn('quota', str(raised.exception))
        self.assertNotIn('test-secret', str(raised.exception))

    @patch.dict('os.environ', {
        'LLM_PROVIDER': 'groq',
        'LLM_MODEL': 'openai/gpt-oss-20b',
    }, clear=True)
    def test_rejects_incomplete_provider_configuration(self):
        with self.assertRaises(LLMConfigurationError):
            generate_response([{'role': 'user', 'content': 'Hello'}])

    @patch.dict('os.environ', {}, clear=True)
    def test_unconfigured_provider_uses_existing_local_agent(self):
        self.assertIsNone(generate_response([{'role': 'user', 'content': 'Hello'}]))


class SlackNotificationTests(SimpleTestCase):
    @patch.dict('os.environ', {
        'SLACK_BOT_TOKEN': 'test-bot-token',
        'SLACK_CHANNEL_ID': 'test-channel',
    }, clear=True)
    @patch('portfolio.slack.requests.post')
    def test_posts_opportunity_to_configured_channel(self, post):
        response = Mock()
        response.json.return_value = {'ok': True}
        post.return_value = response

        attempts = send_notification({'text': 'New opportunity'})

        self.assertEqual(attempts, 1)
        args, kwargs = post.call_args
        self.assertEqual(args[0], 'https://slack.com/api/chat.postMessage')
        self.assertEqual(kwargs['headers']['Authorization'], 'Bearer test-bot-token')
        self.assertEqual(kwargs['json'], {'channel': 'test-channel', 'text': 'New opportunity'})

    @patch.dict('os.environ', {}, clear=True)
    def test_requires_slack_credentials(self):
        with self.assertRaises(SlackConfigurationError):
            send_notification({'text': 'New opportunity'})

    @patch.dict('os.environ', {
        'SLACK_BOT_TOKEN': 'test-bot-token',
        'SLACK_CHANNEL_ID': 'test-channel',
    }, clear=True)
    @patch('portfolio.slack.time.sleep')
    @patch('portfolio.slack.requests.post')
    def test_retries_transient_slack_failures(self, post, _sleep):
        success = Mock()
        success.json.return_value = {'ok': True}
        post.side_effect = [requests.ConnectionError('temporary failure'), success]

        attempts = send_notification({'text': 'New opportunity'})

        self.assertEqual(attempts, 2)
        self.assertEqual(post.call_count, 2)


class GithubSyncProtectionTests(TestCase):
    def test_github_sync_requires_a_production_token(self):
        with (
            override_settings(DEBUG=False),
            patch.dict('os.environ', {}, clear=True),
            patch('portfolio.views.sync_github') as sync,
        ):
            missing_key = APIClient().post('/api/github/sync/')
            self.assertEqual(missing_key.status_code, 503)
            sync.assert_not_called()

        with (
            override_settings(DEBUG=False),
            patch.dict('os.environ', {'GITHUB_SYNC_API_KEY': 'test-sync-key'}, clear=True),
            patch('portfolio.views.sync_github', return_value=1) as sync,
        ):
            denied = APIClient().post(
                '/api/github/sync/',
                HTTP_AUTHORIZATION='Bearer wrong-key',
            )
            self.assertEqual(denied.status_code, 403)
            sync.assert_not_called()

            allowed = APIClient().post(
                '/api/github/sync/',
                HTTP_AUTHORIZATION='Bearer test-sync-key',
            )
            self.assertEqual(allowed.status_code, 200)
            sync.assert_called_once_with()
