from rest_framework.throttling import AnonRateThrottle


class ChatAnonRateThrottle(AnonRateThrottle):
    scope = 'chat'


class OpportunityAnonRateThrottle(AnonRateThrottle):
    scope = 'opportunity'


class GitHubSyncAnonRateThrottle(AnonRateThrottle):
    scope = 'github_sync'
