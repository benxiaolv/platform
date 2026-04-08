from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select
from datetime import datetime, timezone
from app.models.pipeline import Pipeline
from app.models.task import TaskExecution
from app.models.datasource import DataSource
from app.models.agent import AgentConfig
from app.models.template import ContentTemplate
from app.models.channel import Channel
from app.services.datasource_service import DataSourceService
from app.services.content_service import ContentService
from app.services.channel_service import ChannelService


class PipelineService:
    """Service for executing pipelines."""

    @staticmethod
    async def execute_pipeline(
        pipeline: Pipeline, db: AsyncSession, manual_data: dict = None
    ) -> dict:
        """
        Execute a pipeline step by step.

        Args:
            pipeline: Pipeline instance
            db: AsyncSession database session
            manual_data: Optional manual data to use instead of fetching

        Returns:
            dict: Pipeline execution result
        """
        execution_result = {
            "pipeline_id": str(pipeline.id),
            "status": "success",
            "steps": [],
            "error": None,
        }

        try:
            # Parse and execute each step
            steps = pipeline.steps if isinstance(pipeline.steps, list) else []
            current_data = manual_data or {}

            for step_idx, step_config in enumerate(steps):
                step_type = step_config.get("step_type")

                try:
                    if step_type == "fetch_data":
                        result = await PipelineService._execute_fetch_step(
                            step_config, db
                        )
                        current_data.update(result.get("data", {}))

                    elif step_type == "generate_content":
                        result = await PipelineService._execute_generate_step(
                            step_config, current_data, db
                        )
                        current_data.update(result.get("data", {}))

                    elif step_type == "publish":
                        result = await PipelineService._execute_publish_step(
                            step_config, current_data, db
                        )

                    execution_result["steps"].append({
                        "index": step_idx,
                        "type": step_type,
                        "status": "success",
                        "result": result,
                    })

                except Exception as e:
                    execution_result["steps"].append({
                        "index": step_idx,
                        "type": step_type,
                        "status": "failed",
                        "error": str(e),
                    })
                    execution_result["status"] = "failed"
                    execution_result["error"] = f"Step {step_idx} failed: {str(e)}"
                    break

        except Exception as e:
            execution_result["status"] = "failed"
            execution_result["error"] = str(e)

        return execution_result

    @staticmethod
    async def _execute_fetch_step(step_config: dict, db: AsyncSession) -> dict:
        """Execute a fetch_data step."""
        datasource_id = step_config.get("datasource_id")
        if not datasource_id:
            raise ValueError("fetch_data step requires 'datasource_id'")

        # Fetch datasource from DB
        result = await db.execute(
            select(DataSource).where(DataSource.id == datasource_id)
        )
        datasource = result.scalar_one_or_none()
        if not datasource:
            raise ValueError(f"DataSource {datasource_id} not found")

        # Fetch data
        fetched_data = await DataSourceService.fetch_data(datasource)

        return {"type": "fetch_data", "data": fetched_data}

    @staticmethod
    async def _execute_generate_step(
        step_config: dict, context_data: dict, db: AsyncSession
    ) -> dict:
        """Execute a generate_content step."""
        agent_id = step_config.get("agent_id")
        template_id = step_config.get("template_id")

        if not agent_id or not template_id:
            raise ValueError(
                "generate_content step requires 'agent_id' and 'template_id'"
            )

        # Fetch agent and template from DB
        agent_result = await db.execute(
            select(AgentConfig).where(AgentConfig.id == agent_id)
        )
        agent = agent_result.scalar_one_or_none()
        if not agent:
            raise ValueError(f"AgentConfig {agent_id} not found")

        template_result = await db.execute(
            select(ContentTemplate).where(ContentTemplate.id == template_id)
        )
        template = template_result.scalar_one_or_none()
        if not template:
            raise ValueError(f"ContentTemplate {template_id} not found")

        # Generate content
        generated_content = await ContentService.generate_content(
            template, agent, context_data
        )

        return {
            "type": "generate_content",
            "data": {
                "generated_content": generated_content,
                "template_id": str(template_id),
                "agent_id": str(agent_id),
            },
        }

    @staticmethod
    async def _execute_publish_step(
        step_config: dict, context_data: dict, db: AsyncSession
    ) -> dict:
        """Execute a publish step."""
        channel_id = step_config.get("channel_id")
        if not channel_id:
            raise ValueError("publish step requires 'channel_id'")

        # Fetch channel from DB
        channel_result = await db.execute(
            select(Channel).where(Channel.id == channel_id)
        )
        channel = channel_result.scalar_one_or_none()
        if not channel:
            raise ValueError(f"Channel {channel_id} not found")

        # Prepare content for publishing
        publish_content = {
            "title": context_data.get("title", ""),
            "content": context_data.get("generated_content", ""),
            "author": context_data.get("author", ""),
            "digest": context_data.get("digest", ""),
        }

        # Publish
        success = await ChannelService.publish(channel, publish_content)

        return {
            "type": "publish",
            "data": {"channel_id": str(channel_id), "published": success},
        }
