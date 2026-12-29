from django.test import TestCase

from .knowledge import sync_knowledge_base
from .ai_agent import PortfolioAgent
from .models import Profile, KnowledgeDocument


class PortfolioKnowledgeTests(TestCase):
    def setUp(self):
        Profile.objects.create(
            name='Kowshik B H',
            headline='Software Engineer | Cloud & DevOps | AI Agent Engineering',
            introduction='Computer Science graduate focused on cloud engineering and agentic AI.',
            ai_personalization_context='Guidewire automation work with AWS and Kubernetes. Holds CKA and CKAD.',
        )

    def test_sync_indexes_profile_and_agent_retrieves_it(self):
        count = sync_knowledge_base()
        self.assertEqual(count, 1)
        self.assertTrue(KnowledgeDocument.objects.filter(source_type='profile').exists())
        agent = PortfolioAgent()
        docs = agent.retrieve_knowledge('may i know about Kowshik', 'profile')
        self.assertTrue(docs)
        self.assertIn('Kowshik B H', docs[0].content)

    def test_retrieval_finds_kubernetes_and_certification_facts(self):
        from .models import Certification
        Certification.objects.create(
            name='Certified Kubernetes Administrator (CKA)',
            issuer='The Linux Foundation',
            focus_areas='Cluster administration and troubleshooting',
            credential_url='https://example.com/cka',
        )
        sync_knowledge_base()
        docs = PortfolioAgent().retrieve_knowledge('tell me about CKA Kubernetes certification', 'certifications')
        self.assertTrue(any('CKA' in doc.title for doc in docs))
