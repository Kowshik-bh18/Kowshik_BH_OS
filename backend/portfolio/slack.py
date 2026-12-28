import os
import time

import requests


class SlackConfigurationError(RuntimeError):
    pass


class SlackDeliveryError(RuntimeError):
    pass


def _send(payload):
    token = os.getenv('SLACK_BOT_TOKEN', '').strip()
    channel = os.getenv('SLACK_CHANNEL_ID', '').strip()
    webhook = os.getenv('SLACK_WEBHOOK_URL', '').strip()

    if token and channel:
        response = requests.post(
            'https://slack.com/api/chat.postMessage',
            headers={'Authorization': f'Bearer {token}'},
            json={'channel': channel, **payload},
            timeout=(5, 15),
        )
        response.raise_for_status()
        if not response.json().get('ok'):
            raise SlackDeliveryError('Slack rejected the notification.')
        return

    if webhook:
        response = requests.post(webhook, json=payload, timeout=(5, 15))
        response.raise_for_status()
        return

    raise SlackConfigurationError('Slack bot token and channel ID are not configured.')


def send_notification(payload, attempts=3):
    last_error = None
    for attempt in range(attempts):
        try:
            _send(payload)
            return attempt + 1
        except SlackConfigurationError:
            raise
        except (requests.RequestException, SlackDeliveryError) as exc:
            last_error = exc
            if attempt + 1 < attempts:
                time.sleep(0.5 * (attempt + 1))
    raise SlackDeliveryError(
        f'Slack notification failed after {attempts} attempts ({type(last_error).__name__}).'
    ) from last_error
