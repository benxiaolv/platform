from jinja2 import Template
from app.models.template import ContentTemplate
from app.models.agent import AgentConfig
from app.services.llm_service import LLMService


class ContentService:
    """Service for generating content from templates."""

    @staticmethod
    async def generate_content(
        template: ContentTemplate,
        agent: AgentConfig,
        data: dict,
        system_prompt: str = None,
    ) -> str:
        """
        Generate content using a template and LLM.

        Args:
            template: ContentTemplate instance
            agent: AgentConfig instance with LLM settings
            data: Dictionary of variables for template rendering
            system_prompt: Optional override system prompt

        Returns:
            str: Generated content
        """
        # Render Jinja2 template with provided data
        jinja_template = Template(template.prompt_template)
        rendered_prompt = jinja_template.render(**data)

        # Build messages for LLM
        messages = []

        if system_prompt or agent.system_prompt:
            messages.append({
                "role": "system",
                "content": system_prompt or agent.system_prompt,
            })

        messages.append({"role": "user", "content": rendered_prompt})

        # Call LLM
        response = await LLMService.call_llm(agent, messages)

        return response
