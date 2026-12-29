from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ('portfolio', '0004_profile_ai_personalization'),
    ]

    operations = [
        migrations.CreateModel(
            name='KnowledgeDocument',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('source_type', models.CharField(max_length=40)),
                ('source_key', models.CharField(max_length=180)),
                ('title', models.CharField(max_length=240)),
                ('content', models.TextField()),
                ('tags', models.JSONField(blank=True, default=list)),
                ('updated_at', models.DateTimeField(auto_now=True)),
            ],
            options={
                'ordering': ['source_type', 'title'],
                'constraints': [
                    models.UniqueConstraint(fields=('source_type', 'source_key'), name='uniq_knowledge_source'),
                ],
                'indexes': [
                    models.Index(fields=['source_type'], name='knowledge_source_type'),
                ],
            },
        ),
    ]
