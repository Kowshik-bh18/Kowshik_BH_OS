import os
import requests
from django.utils import timezone
from django.utils.text import slugify
from .models import Project


def sync_github(username=None):
    username = username or os.getenv('GITHUB_USERNAME', 'Kowshik-bh18')
    headers = {'Accept': 'application/vnd.github+json'}
    token = os.getenv('GITHUB_TOKEN')
    if token:
        headers['Authorization'] = f'Bearer {token}'

    response = requests.get(
        f'https://api.github.com/users/{username}/repos',
        params={'per_page': 100, 'sort': 'updated'},
        headers=headers,
        timeout=20,
    )
    response.raise_for_status()
    synced = 0
    for repo in response.json():
        if repo.get('archived') or repo.get('fork'):
            continue
        readme = ''
        readme_response = requests.get(
            f"https://api.github.com/repos/{repo['full_name']}/readme",
            headers=headers,
            timeout=20,
        )
        if readme_response.ok:
            import base64
            readme = base64.b64decode(readme_response.json().get('content', '')).decode('utf-8', errors='replace')
        language_response = requests.get(
            repo['languages_url'],
            headers=headers,
            timeout=20,
        )
        technologies = list(language_response.json().keys()) if language_response.ok else []

        project, _ = Project.objects.update_or_create(
            github_id=str(repo['id']),
            defaults={
                'name': repo['name'].replace('-', ' ').replace('_', ' ').title(),
                'slug': slugify(repo['name'])[:50],
                'description': repo.get('description') or 'No public description has been added to this repository.',
                'repository_url': repo['html_url'],
                'live_url': repo.get('homepage') or '',
                'technologies': technologies,
                'topics': repo.get('topics', []),
                'category': 'AI / Agent' if any(word in ' '.join(repo.get('topics', [])).lower() for word in ('ai', 'llm', 'rag', 'agent')) else '',
                'readme': readme[:50000],
                'stars': repo.get('stargazers_count', 0),
                'last_synced_at': timezone.now(),
            },
        )
        synced += 1
    return synced
