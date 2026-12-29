import re

import requests
import hmac
import os

from django.core.management import call_command

from django.conf import settings
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import AgentExecution, KnowledgeDocument, Profile, Experience, Education, Skill, Certification, Project, VisitorSession, Conversation, ConversationMessage, Opportunity, Notification
from .serializers import ProfileSerializer, ExperienceSerializer, EducationSerializer, SkillSerializer, CertificationSerializer, ProjectSerializer, OpportunitySerializer
from .ai_agent import PortfolioAgent
from .github_sync import sync_github
from .llm import LLMConfigurationError
from .slack import SlackConfigurationError, SlackDeliveryError, send_notification
from .throttles import ChatAnonRateThrottle, GitHubSyncAnonRateThrottle, OpportunityAnonRateThrottle


def _ensure_portfolio_knowledge():
    """Populate an empty production database once and keep its RAG index current."""
    if not Profile.objects.exists():
        call_command('seed_portfolio', skip_github_sync=True, verbosity=0)
    from .knowledge import sync_knowledge_base
    sync_knowledge_base()


def _interaction_summary(message, persona, intent, turn):
    normalized = f' {message.casefold()} '
    topic_signals = (
        ('Kubernetes / certifications', ('kubernetes', 'k8s', 'cka', 'ckad', 'cks', 'certification', 'credential', 'kube')),
        ('AI / agent', ('artificial intelligence', ' ai ', 'agent', 'chatbot', 'llm', 'rag')),
        ('Cloud / DevOps', ('cloud', 'devops', 'aws', 'docker', 'terraform', 'ci/cd')),
        ('Projects / GitHub', ('project', 'github', 'repository', 'repo', 'code')),
        ('Experience / skills', ('experience', 'skill', 'career', 'resume', 'background')),
        ('Hiring / collaboration', ('hire', 'hiring', 'job', 'recruit', 'collaborat', 'startup')),
        ('Portfolio feedback', ('portfolio', 'website', 'design', 'layout', ' ui ', 'suggest')),
    )
    topics = [
        label for label, signals in topic_signals
        if any(signal in normalized for signal in signals)
    ]
    if not topics:
        topics = ['General portfolio']

    suggestion = bool(re.search(
        r'\b(suggest(?:ion)?|recommend(?:ation)?|feature request|you should|it would be great)\b',
        normalized,
    ))
    signal = 'Visitor suggestion' if suggestion else 'Visitor question / request'
    topic_summary = ', '.join(topics)
    text = (
        ':robot_face: *Portfolio AI · visitor interaction*\n'
        f':bulb: *Signal:* {signal}\n'
        f':compass: *Topics:* {topic_summary}\n'
        f':label: *Intent:* {persona} / {intent}\n'
        f':repeat: *Turn:* {turn}\n'
        f':bar_chart: *Message length:* {len(message)} characters\n'
        ':lock: _Exact visitor text and personal details are intentionally omitted._'
    )
    return {
        'text': text,
        'metrics': {
            'signal': signal,
            'topics': topics,
            'persona': persona,
            'intent': intent,
            'turn': turn,
            'message_length': len(message),
        },
    }


def _persist_agent_execution(agent):
    if not agent.trace:
        return
    AgentExecution.objects.create(
        persona=agent.persona,
        intent=agent.intent,
        outcome=agent.trace[-1]['status'],
        duration_ms=max(0, round(sum(step['duration_ms'] for step in agent.trace))),
        stages=agent.trace,
    )


@api_view(['GET'])
@permission_classes([AllowAny])
def profile_api(request):
    _ensure_portfolio_knowledge()
    profile = Profile.objects.filter(is_active=True).first()
    return Response({
        'profile': ProfileSerializer(profile).data if profile else None,
        'education': EducationSerializer(Education.objects.all(), many=True).data,
        'certifications': CertificationSerializer(Certification.objects.all(), many=True).data,
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def projects_api(request):
    query = request.query_params.get('q', '')
    projects = list(Project.objects.all())
    if query:
        projects = [project for project in projects if query.lower() in ' '.join([
            project.name, project.description, ' '.join(project.technologies or [])
        ]).lower()]
    return Response(ProjectSerializer(projects, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def experience_api(request):
    return Response({'experience': ExperienceSerializer(Experience.objects.all(), many=True).data})


@api_view(['GET'])
@permission_classes([AllowAny])
def skills_api(request):
    return Response(SkillSerializer(Skill.objects.all(), many=True).data)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([ChatAnonRateThrottle])
def chat_api(request):
    message = str(request.data.get('message', '')).strip()
    if not message:
        return Response({'detail': 'Message is required.'}, status=400)
    if len(message) > 1500:
        return Response({'detail': 'Message is too long.'}, status=400)

    _ensure_portfolio_knowledge()

    session_key = str(request.data.get('session_key') or 'anon')[:64]
    if session_key == 'anon':
        session_key = request.session.session_key
        if not session_key:
            request.session['portfolio_created'] = True
            request.session.save()
            session_key = request.session.session_key or 'anon-portfolio'
    visitor, _ = VisitorSession.objects.get_or_create(session_key=session_key)
    conversation, _ = Conversation.objects.get_or_create(session=visitor)
    history = [
        {'role': 'assistant' if item.role == 'assistant' else 'user', 'content': item.content}
        for item in conversation.messages.order_by('-created_at')[:8][::-1]
    ]
    agent = PortfolioAgent()
    try:
        persona, intent, relevant, answer = agent.run(message, history)
    except LLMConfigurationError as exc:
        _persist_agent_execution(agent)
        return Response({'detail': str(exc)}, status=503)
    _persist_agent_execution(agent)
    visitor.persona = persona
    visitor.intent = intent
    visitor.save(update_fields=['persona', 'intent', 'last_seen_at'])
    turn = conversation.messages.filter(role='visitor').count() + 1
    ConversationMessage.objects.create(conversation=conversation, role='visitor', content=message, persona=persona, intent=intent)
    ConversationMessage.objects.create(conversation=conversation, role='assistant', content=answer, persona=persona, intent=intent)
    interaction = _interaction_summary(message, persona, intent, turn)
    notification = Notification.objects.create(event='agent_interaction', payload=interaction)
    try:
        notification.attempts = send_notification({'text': interaction['text']})
        notification.delivered = True
    except SlackConfigurationError as exc:
        notification.last_error = str(exc)
    except SlackDeliveryError as exc:
        notification.attempts = 3
        notification.last_error = str(exc)
    finally:
        notification.save()
    return Response({
        'session_key': session_key,
        'persona': persona,
        'intent': intent,
        'answer': answer,
        'ai_status': agent.response_mode,
        'projects': ProjectSerializer(relevant, many=True).data,
        'retrieval': agent.retrieval_method,
        'knowledge_sources': len(getattr(agent, 'knowledge_results', [])),
    })


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([OpportunityAnonRateThrottle])
def opportunity_api(request):
    serializer = OpportunitySerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data
    if not data.get('consented'):
        return Response({'detail': 'Consent is required before storing contact information.'}, status=400)
    opportunity = Opportunity.objects.create(
        name=data.get('name', ''),
        email=data.get('email', ''),
        category=data.get('category', 'other'),
        requirement=data.get('requirement', ''),
        budget=data.get('budget', ''),
        timeline=data.get('timeline', ''),
        consented=True,
        ai_summary=f"{data.get('category', 'Opportunity')} request: {data.get('requirement', '')[:500]}",
    )
    payload = {'text': (
        ':briefcase: *New portfolio opportunity*\n'
        f":bust_in_silhouette: *Name:* {opportunity.name or 'Not provided'}\n"
        f":label: *Category:* {opportunity.category}\n"
        f":page_facing_up: *Requirement:* {opportunity.requirement}\n"
        f":moneybag: *Budget:* {opportunity.budget or 'Not provided'}\n"
        f":calendar: *Timeline:* {opportunity.timeline or 'Not provided'}\n"
        f":email: *Email:* {opportunity.email or 'Not provided'}"
    )}
    notification = Notification.objects.create(event='opportunity_created', payload=payload)
    try:
        notification.attempts = send_notification(payload)
        notification.delivered = True
    except SlackConfigurationError as exc:
        notification.last_error = str(exc)
    except SlackDeliveryError as exc:
        notification.attempts = 3
        notification.last_error = str(exc)
    finally:
        notification.save()
    return Response({'id': opportunity.id, 'status': opportunity.status}, status=201)


@api_view(['POST'])
@throttle_classes([GitHubSyncAnonRateThrottle])
@permission_classes([AllowAny])
def github_sync_api(request):
    if not settings.DEBUG:
        api_key = os.getenv('GITHUB_SYNC_API_KEY', '').strip()
        if not api_key:
            return Response({'detail': 'GitHub sync is not configured.'}, status=503)
        if not hmac.compare_digest(request.headers.get('Authorization', ''), f'Bearer {api_key}'):
            return Response({'detail': 'Not authorized.'}, status=403)
    try:
        count = sync_github()
        return Response({'synced': count})
    except requests.RequestException as exc:
        return Response({'detail': str(exc)}, status=502)


@api_view(["GET"])
@permission_classes([AllowAny])
def health_api(request):
    return Response({"status": "ok"})
