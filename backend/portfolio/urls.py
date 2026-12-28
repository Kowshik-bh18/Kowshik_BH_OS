from django.urls import path
from . import views

urlpatterns = [
    path("health/", views.health_api, name="health"),
    path("profile/", views.profile_api),
    path("projects/", views.projects_api),
    path("experience/", views.experience_api),
    path("skills/", views.skills_api),
    path("chat/", views.chat_api),
    path("opportunities/", views.opportunity_api),
    path("github/sync/", views.github_sync_api),
]
