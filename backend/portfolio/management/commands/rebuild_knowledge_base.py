from django.core.management.base import BaseCommand
from portfolio.knowledge import sync_knowledge_base


class Command(BaseCommand):
    help = 'Rebuild the searchable PostgreSQL portfolio knowledge base.'

    def handle(self, *args, **options):
        count = sync_knowledge_base()
        self.stdout.write(self.style.SUCCESS(f'Synchronized {count} portfolio knowledge documents.'))
