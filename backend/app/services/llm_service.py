import httpx
from typing import Optional
from app.models.agent import AgentConfig
from app.utils.encryption import decrypt_string
from app.core.config import settings
import json


class LLMService:
    """Service for calling various LLM providers."""

    @staticmethod
    async def call_llm(
        agent_config: AgentConfig, messages: list[dict], temperature: Optional[float] = None
    ) -> str:
        """
        Call LLM with the given agent config and messages.

        Args:
            agent_config: AgentConfig instance with provider and model info
            messages: List of message dicts with 'role' and 'content'
            temperature: Optional override for temperature

        Returns:
            str: The LLM response text
        """
        api_key = decrypt_string(agent_config.api_key_encrypted)
        temp = temperature or agent_config.temperature

        if agent_config.llm_provider.lower() == "openai":
            return await LLMService._call_openai(
                api_key, agent_config.llm_model, messages, temp, agent_config.max_tokens
            )
        elif agent_config.llm_provider.lower() == "anthropic":
            return await LLMService._call_anthropic(
                api_key, agent_config.llm_model, messages, temp, agent_config.max_tokens
            )
        elif agent_config.llm_provider.lower() == "deepseek":
            return await LLMService._call_deepseek(
                api_key, agent_config.llm_model, messages, temp, agent_config.max_tokens
            )
        elif agent_config.llm_provider.lower() == "zhipu":
            return await LLMService._call_zhipu(
                api_key, agent_config.llm_model, messages, temp, agent_config.max_tokens
            )
        elif agent_config.llm_provider.lower() == "qwen":
            return await LLMService._call_qwen(
                api_key, agent_config.llm_model, messages, temp, agent_config.max_tokens
            )
        elif agent_config.llm_provider.lower() == "custom":
            return await LLMService._call_custom(
                api_key,
                agent_config.api_base_url,
                agent_config.llm_model,
                messages,
                temp,
                agent_config.max_tokens,
            )
        else:
            raise ValueError(f"Unsupported LLM provider: {agent_config.llm_provider}")

    @staticmethod
    async def _call_openai(
        api_key: str, model: str, messages: list[dict], temperature: float, max_tokens: int
    ) -> str:
        """Call OpenAI API."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.OPENAI_API_BASE}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]

    @staticmethod
    async def _call_anthropic(
        api_key: str, model: str, messages: list[dict], temperature: float, max_tokens: int
    ) -> str:
        """Call Anthropic API (Claude)."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.ANTHROPIC_API_BASE}/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": model,
                    "max_tokens": max_tokens,
                    "messages": messages,
                    "temperature": temperature,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["content"][0]["text"]

    @staticmethod
    async def _call_deepseek(
        api_key: str, model: str, messages: list[dict], temperature: float, max_tokens: int
    ) -> str:
        """Call Deepseek API (OpenAI-compatible)."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.DEEPSEEK_API_BASE}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]

    @staticmethod
    async def _call_zhipu(
        api_key: str, model: str, messages: list[dict], temperature: float, max_tokens: int
    ) -> str:
        """Call Zhipu (GLM) API."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.ZHIPU_API_BASE}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]

    @staticmethod
    async def _call_qwen(
        api_key: str, model: str, messages: list[dict], temperature: float, max_tokens: int
    ) -> str:
        """Call Alibaba Qwen API."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{settings.QWEN_API_BASE}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "messages": messages,
                    "parameters": {
                        "temperature": temperature,
                        "max_tokens": max_tokens,
                    },
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["output"]["choices"][0]["message"]["content"]

    @staticmethod
    async def _call_custom(
        api_key: str,
        api_base: str,
        model: str,
        messages: list[dict],
        temperature: float,
        max_tokens: int,
    ) -> str:
        """Call custom OpenAI-compatible endpoint."""
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{api_base}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "messages": messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens,
                },
                timeout=30.0,
            )
            response.raise_for_status()
            data = response.json()
            return data["choices"][0]["message"]["content"]
