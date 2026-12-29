import os

import requests


class LLMConfigurationError(RuntimeError):
    pass


class LLMProviderError(RuntimeError):
    def __init__(self, message, category='provider'):
        super().__init__(message)
        self.category = category


def generate_response(messages):
    provider = os.getenv('LLM_PROVIDER', '').strip().lower()
    api_key = os.getenv('LLM_API_KEY', '').strip()
    model = os.getenv('LLM_MODEL', '').strip()

    if not provider and not api_key and not model:
        return None
    if provider != 'groq':
        raise LLMConfigurationError('LLM_PROVIDER must be configured as groq.')
    if not api_key or not model:
        raise LLMConfigurationError('LLM_API_KEY and LLM_MODEL must both be configured.')

    try:
        response = requests.post(
            'https://api.groq.com/openai/v1/chat/completions',
            headers={
                'Authorization': f'Bearer {api_key}',
                'Content-Type': 'application/json',
            },
            json={
                'model': model,
                'messages': messages,
                'temperature': 0.45,
                'top_p': 0.9,
                'max_completion_tokens': 900,
            },
            timeout=(5, 45),
        )
        response.raise_for_status()
        content = response.json()['choices'][0]['message']['content']
        if not isinstance(content, str) or not content.strip():
            raise LLMProviderError('The configured LLM returned an empty response.')
        return content.strip()
    except requests.Timeout:
        raise LLMProviderError('The Groq request timed out.', 'timeout') from None
    except requests.ConnectionError:
        raise LLMProviderError('The connection to Groq failed.', 'connection') from None
    except requests.HTTPError as exc:
        status_code = exc.response.status_code if exc.response is not None else None
        if status_code in (401, 403):
            message, category = 'Groq rejected the configured API credentials.', 'authentication'
        elif status_code == 429:
            message, category = 'Groq rate limit or usage quota was reached.', 'rate_limit'
        elif status_code is not None and status_code >= 500:
            message, category = 'Groq returned a server error.', 'upstream'
        else:
            message, category = (
                f'Groq rejected the request (HTTP {status_code}).',
                'request_rejected',
            )
        raise LLMProviderError(message, category) from None
    except requests.RequestException:
        raise LLMProviderError('The Groq request could not be completed.', 'provider_request') from None
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise LLMProviderError(
            'The configured LLM returned an invalid response.',
            'invalid_response',
        ) from exc
