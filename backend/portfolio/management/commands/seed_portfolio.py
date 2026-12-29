from django.core.management.base import BaseCommand
from portfolio.models import Profile, Experience, Education, Skill, Certification, Project
from portfolio.github_sync import sync_github


class Command(BaseCommand):
    help = "Seed Kowshik's verified portfolio profile and sync public GitHub projects."

    def add_arguments(self, parser):
        parser.add_argument(
            '--skip-github-sync',
            action='store_true',
            help='Seed profile and resume projects without making GitHub API requests.',
        )

    def handle(self, *args, **options):
        Profile.objects.update_or_create(
            name='Kowshik B H',
            defaults={
                'headline': 'Software Engineer | Cloud & DevOps | AI Agent Engineering',
                'introduction': (
                    'Computer Science graduate focused on building scalable and reliable software systems, '
                    'with experience in agentic AI, RAG applications, backend engineering, and cloud automation.'
                ),
                'ai_personalization_context': (
                    'Kowshik says KodeKloud has helped him learn Kubernetes. His public GitHub profile describes '
                    'Guidewire automation work involving AWS, Kubernetes, CI/CD, JFrog Artifactory, SonarQube, '
                    'Jira, and Confluence, and previous Edufu work building backend REST APIs and LLM/RAG systems. '
                    'He is interested in system design and cloud-native deployment. He holds CKA and CKAD; CKS is '
                    'a future goal, not an earned certification.'
                ),
                'location': 'Bengaluru, India',
                'email': 'kowshikbh18@gmail.com',
                'linkedin_url': 'https://www.linkedin.com/in/kowshikbh',
                'github_url': 'https://github.com/Kowshik-bh18',
                'leetcode_url': 'https://leetcode.com/u/kbh_6281',
            },
        )
        Experience.objects.update_or_create(
            company='Guidewire Software', role='Automation Engineer Intern',
            defaults={
                'start_date': 'Jun 2026', 'end_date': 'Present', 'location': 'Bengaluru, India',
                'summary': 'Developing Python and Bash automation for AWS and Kubernetes workflows, contributing to agentic AI solutions, supporting CI/CD pipelines, and collaborating in an Agile environment.',
                'order': 1,
            },
        )
        Experience.objects.update_or_create(
            company='Edufu Technologies (CampusPe)', role='Generative AI Intern',
            defaults={
                'start_date': 'Feb 2026', 'end_date': 'May 2026',
                'summary': 'Built LLM and RAG systems, developed backend services and REST APIs for AI features, and applied prompt engineering to LLM workflows.',
                'order': 2,
            },
        )
        Education.objects.update_or_create(
            institution='CMR Institute of Technology',
            defaults={
                'degree': 'Bachelor of Engineering in Computer Science and Engineering',
                'period': '2022 - 2026', 'location': 'Bengaluru, India', 'details': 'CGPA: 9.03',
            },
        )
        skill_groups = {
            'Languages': ['Python', 'Java', 'JavaScript', 'Go', 'C'],
            'Backend': ['Django', 'REST APIs', 'PostgreSQL', 'MySQL', 'SQLite'],
            'Cloud & DevOps': ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'GitHub Actions', 'Linux'],
            'AI & Agents': ['LangChain', 'LangGraph', 'LangSmith', 'Amazon Bedrock', 'RAG', 'Prompt Engineering'],
        }
        for category, names in skill_groups.items():
            for name in names:
                Skill.objects.update_or_create(name=name, category=category, defaults={'level': 88 if category in ('Languages', 'Cloud & DevOps') else 82})
        for credential in [
            Certification(
                name='Certified Kubernetes Administrator (CKA)',
                issuer='The Linux Foundation',
                credential_url='https://www.credly.com/badges/65c4b6c7-1c1c-4474-b0f3-d1ba40b30856/public_url',
                badge_image_url='https://images.credly.com/images/8b8ed108-e77d-4396-ac59-2504583b9d54/linkedin_thumb_cka_from_cncfsite__281_29.png',
                focus_areas='Cluster administration, installation, networking, scheduling, security, maintenance, and troubleshooting',
            ),
            Certification(
                name='Certified Kubernetes Application Developer (CKAD)',
                issuer='The Linux Foundation',
                credential_url='https://www.credly.com/badges/921d3e02-f29f-4dc3-9db0-41f5fc60b71f',
                badge_image_url='https://images.credly.com/images/cc8adc83-1dc6-4d57-8e20-22171247e052/linkedin_thumb_blob',
                focus_areas='Kubernetes application resources, core primitives, observability, networking, and persistent state',
            ),
        ]:
            Certification.objects.update_or_create(
                name=credential.name,
                defaults={
                    'issuer': credential.issuer, 'year': credential.year,
                    'credential_url': credential.credential_url,
                    'badge_image_url': credential.badge_image_url,
                    'focus_areas': credential.focus_areas,
                },
            )
        Project.objects.update_or_create(
            slug='aiml-roadmap-generator',
            defaults={
                'name': 'AI/ML-Based Roadmap Generator',
                'slug': 'aiml-roadmap-generator',
                'description': 'A personalized learning roadmap generator using large language models, retrieval-augmented generation, and vector search to map skills into practical learning paths.',
                'technologies': ['Python', 'Django', 'RAG', 'LLM', 'Pinecone'],
                'topics': ['AI agents', 'RAG', 'personalized learning'],
                'category': 'AI / Agent',
                'featured': True,
            },
        )
        Project.objects.update_or_create(
            slug='kubeagent',
            defaults={
                'name': 'Kubeagent',
                'slug': 'kubeagent',
                'description': 'A Kubernetes-focused agent and deployment automation project exploring Go and cloud-native operations.',
                'technologies': ['Go', 'Kubernetes'],
                'topics': ['Kubernetes', 'cloud native', 'automation'],
                'category': 'Cloud Native',
                'featured': True,
            },
        )
        Project.objects.update_or_create(
            slug='dormitory-management-system',
            defaults={
                'name': 'Dormitory Management System',
                'slug': 'dormitory-management-system',
                'description': 'A full-stack hostel management system for room allocation, visitor tracking, student workflows, role-based access control, and chatbot assistance.',
                'technologies': ['Django', 'HTML', 'CSS', 'JavaScript', 'SQLite'],
                'category': 'Full-Stack',
                'featured': True,
            },
        )
        Project.objects.update_or_create(
            slug='smart-city-management-system',
            defaults={
                'name': 'Smart City Management System',
                'slug': 'smart-city-management-system',
                'description': 'A centralized issue reporting platform with real-time tracking, REST APIs, and Google Maps and Weather API integrations.',
                'technologies': ['Django', 'REST APIs', 'JavaScript', 'Bootstrap', 'Google Maps API'],
                'category': 'Full-Stack',
                'featured': True,
            },
        )
        count = 0
        if not options['skip_github_sync']:
            try:
                count = sync_github()
            except Exception as exc:
                self.stderr.write(f'GitHub sync skipped: {exc}')
        self.stdout.write(self.style.SUCCESS(f'Portfolio seeded. GitHub repositories synchronized: {count}'))
