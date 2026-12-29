from django.contrib import admin
from .models import *


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('name', 'headline', 'updated_at')


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'featured', 'stars', 'last_synced_at')
    list_filter = ('featured', 'category')
    search_fields = ('name', 'description', 'technologies')


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'budget', 'timeline', 'status', 'created_at')
    list_filter = ('category', 'status')
    search_fields = ('name', 'email', 'requirement')


@admin.register(AgentExecution)
class AgentExecutionAdmin(admin.ModelAdmin):
    list_display = ('created_at', 'persona', 'intent', 'outcome', 'duration_ms')
    list_display_links = ('created_at',)
    list_filter = ('outcome', 'persona', 'intent')
    readonly_fields = ('created_at', 'persona', 'intent', 'outcome', 'duration_ms', 'stages')
    fields = readonly_fields
    ordering = ('-created_at',)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


admin.site.register([Experience, Education, Skill, Certification])
admin.site.register([VisitorSession, Conversation, ConversationMessage, Notification])

# Register your models here.

from .models import KnowledgeDocument
admin.site.register(KnowledgeDocument)
