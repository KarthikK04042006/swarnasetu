"""Optional Anthropic Claude API helper (falls back cleanly when key is unset)."""

import os
from typing import Optional

import httpx


def call_anthropic(
    *,
    system_prompt: str,
    user_prompt: str,
    max_tokens: int = 350,
) -> Optional[str]:
    """Call Anthropic Messages API if ANTHROPIC_API_KEY is configured; else return None."""
    api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    if not api_key:
        return None

    model = os.getenv("ANTHROPIC_MODEL", "claude-3-5-haiku-latest")
    try:
        resp = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": api_key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": model,
                "max_tokens": max_tokens,
                "system": system_prompt,
                "messages": [{"role": "user", "content": user_prompt}],
            },
            timeout=10.0,
        )
        resp.raise_for_status()
        data = resp.json()
        blocks = data.get("content", [])
        texts = [b.get("text", "") for b in blocks if b.get("type") == "text"]
        result = "\n".join(texts).strip()
        return result or None
    except Exception:
        return None

