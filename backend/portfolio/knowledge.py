import re

from .models import Profile, Experience, Education, Skill, Certification, Project, KnowledgeDocument


def _tags(text):
    return sorted({
        token for token in re.findall(r'[a-z0-9][a-z0-9+#.-]*', text.casefold())
        if len(token) > 2
    })


def sync_knowledge_base():
    """Upsert searchable documents from the canonical portfolio tables."""
    documents = []
    profile = Profile.objects.filter(is_active=True).first()
    if profile:
        content = '\n'.join(filter(None, [
            f'Name: {profile.name}',
            f'Headline: {profile.headline}',
            f'Introduction: {profile.introduction}',
            f'Location: {profile.location}',
            f'Owner-provided AI context: {profile.ai_personalization_context}',
            f'GitHub: {profile.github_url}',
            f'LinkedIn: {profile.linkedin_url}',
            f'LeetCode: {profile.leetcode_url}',
            f'Contact: {profile.email}',
        ]))
        documents.append(('profile', str(profile.pk), f'{profile.name} — profile and professional summary', content))

    for item in Experience.objects.all():
        content = (
            f'{item.role} at {item.company}. {item.start_date} to {item.end_date}. '
            f'{item.location}. {item.summary}'
        )
        documents.append(('experience', str(item.pk), f'{item.role} — {item.company}', content))

    for item in Education.objects.all():
        content = (
            f'{item.degree} at {item.institution}. Period: {item.period}. '
            f'{item.location}. {item.details}'
        )
        documents.append(('education', str(item.pk), f'{item.degree} — {item.institution}', content))

    for category in Skill.objects.values_list('category', flat=True).distinct():
        items = list(Skill.objects.filter(category=category).order_by('name'))
        content = f'{category}: ' + ', '.join(item.name for item in items)
        documents.append(('skill', category.casefold(), f'{category} skills', content))

    for item in Certification.objects.all():
        content = (
            f'{item.name}. Issuer: {item.issuer}. Year: {item.year}. '
            f'Focus areas: {item.focus_areas}. Credential URL: {item.credential_url}.'
        )
        documents.append(('certification', str(item.pk), item.name, content))

    for item in Project.objects.all():
        content = '\n'.join(filter(None, [
            f'Project: {item.name}',
            f'Category: {item.category}',
            f'Description: {item.description}',
            f'Technologies: {", ".join(item.technologies or [])}',
            f'Topics: {", ".join(item.topics or [])}',
            f'Architecture: {item.architecture}',
            f'Readme: {item.readme[:7000]}',
            f'Repository: {item.repository_url}',
            f'Live demo: {item.live_url}',
        ]))
        documents.append(('project', str(item.pk), item.name, content))

    active_keys = set()
    for source_type, source_key, title, content in documents:
        active_keys.add((source_type, source_key))
        KnowledgeDocument.objects.update_or_create(
            source_type=source_type,
            source_key=source_key,
            defaults={'title': title, 'content': content, 'tags': _tags(f'{title} {content}')},
        )

    stale = [
        item.pk for item in KnowledgeDocument.objects.all()
        if (item.source_type, item.source_key) not in active_keys
    ]
    if stale:
        KnowledgeDocument.objects.filter(pk__in=stale).delete()
    return len(documents)
