from django.db import models
from django.utils import timezone


class Profile(models.Model):
    name = models.CharField(max_length=120)
    headline = models.CharField(max_length=240)
    introduction = models.TextField()
    ai_personalization_context = models.TextField(
        blank=True,
        help_text='Private AI context; this field is excluded from the public profile API.',
    )
    location = models.CharField(max_length=120, blank=True)
    email = models.EmailField(blank=True)
    linkedin_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    leetcode_url = models.URLField(blank=True)
    resume = models.FileField(upload_to='resumes/', blank=True, null=True)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name


class Experience(models.Model):
    company = models.CharField(max_length=160)
    role = models.CharField(max_length=160)
    start_date = models.CharField(max_length=40)
    end_date = models.CharField(max_length=40, default='Present')
    location = models.CharField(max_length=120, blank=True)
    summary = models.TextField()
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', '-id']


class Education(models.Model):
    institution = models.CharField(max_length=160)
    degree = models.CharField(max_length=180)
    period = models.CharField(max_length=40)
    location = models.CharField(max_length=120, blank=True)
    details = models.CharField(max_length=240, blank=True)


class Skill(models.Model):
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=100)
    level = models.PositiveSmallIntegerField(default=80)

    class Meta:
        ordering = ['category', 'name']


class Certification(models.Model):
    name = models.CharField(max_length=160)
    issuer = models.CharField(max_length=160, blank=True)
    year = models.CharField(max_length=20, blank=True)
    credential_url = models.URLField(blank=True)
    badge_image_url = models.URLField(blank=True)
    focus_areas = models.CharField(max_length=500, blank=True)


class Project(models.Model):
    name = models.CharField(max_length=180)
    slug = models.SlugField(unique=True)
    description = models.TextField()
    repository_url = models.URLField(blank=True)
    live_url = models.URLField(blank=True)
    technologies = models.JSONField(default=list, blank=True)
    topics = models.JSONField(default=list, blank=True)
    category = models.CharField(max_length=100, blank=True)
    readme = models.TextField(blank=True)
    architecture = models.TextField(blank=True)
    featured = models.BooleanField(default=False)
    stars = models.PositiveIntegerField(default=0)
    github_id = models.CharField(max_length=80, blank=True)
    last_synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-featured', '-stars', 'name']

    def __str__(self):
        return self.name


class VisitorSession(models.Model):
    session_key = models.CharField(max_length=64, unique=True)
    persona = models.CharField(max_length=40, blank=True)
    intent = models.CharField(max_length=60, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now=True)


class Conversation(models.Model):
    session = models.ForeignKey(VisitorSession, on_delete=models.CASCADE, related_name='conversations')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class ConversationMessage(models.Model):
    conversation = models.ForeignKey(Conversation, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=20)
    content = models.TextField()
    intent = models.CharField(max_length=60, blank=True)
    persona = models.CharField(max_length=40, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']


class Opportunity(models.Model):
    STATUS_CHOICES = [
        ('new', 'New'),
        ('reviewing', 'Reviewing'),
        ('accepted', 'Accepted'),
        ('follow_up', 'Follow-up'),
        ('closed', 'Closed'),
    ]
    CATEGORY_CHOICES = [
        ('freelance', 'Freelance project'),
        ('hiring', 'Hiring opportunity'),
        ('collaboration', 'Technical collaboration'),
        ('startup', 'Startup opportunity'),
        ('cloud', 'Cloud / DevOps consulting'),
        ('other', 'Other'),
    ]
    name = models.CharField(max_length=120, blank=True)
    email = models.EmailField(blank=True)
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default='other')
    requirement = models.TextField()
    budget = models.CharField(max_length=120, blank=True)
    timeline = models.CharField(max_length=120, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='new')
    consented = models.BooleanField(default=False)
    ai_summary = models.TextField(blank=True)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at']


class Notification(models.Model):
    event = models.CharField(max_length=120)
    payload = models.JSONField(default=dict)
    delivered = models.BooleanField(default=False)
    attempts = models.PositiveSmallIntegerField(default=0)
    last_error = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class AgentExecution(models.Model):
    OUTCOME_CHOICES = [
        ('complete', 'Complete'),
        ('fallback', 'Verified fallback'),
        ('failed', 'Failed'),
    ]

    persona = models.CharField(max_length=40)
    intent = models.CharField(max_length=60)
    outcome = models.CharField(max_length=20, choices=OUTCOME_CHOICES)
    duration_ms = models.PositiveIntegerField(default=0)
    stages = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['created_at'], name='agent_exec_created'),
        ]

    def __str__(self):
        return f'{self.intent} · {self.outcome} · {self.created_at:%Y-%m-%d %H:%M}'

# Create your models here.


class KnowledgeDocument(models.Model):
    """Searchable, owner-curated portfolio knowledge stored in the primary database."""

    source_type = models.CharField(max_length=40)
    source_key = models.CharField(max_length=180)
    title = models.CharField(max_length=240)
    content = models.TextField()
    tags = models.JSONField(default=list, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['source_type', 'title']
        constraints = [
            models.UniqueConstraint(fields=['source_type', 'source_key'], name='uniq_knowledge_source'),
        ]
        indexes = [
            models.Index(fields=['source_type'], name='knowledge_source_type'),
        ]

    def __str__(self):
        return f'{self.source_type}: {self.title}'
