from celery import shared_task
import asyncio
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.models.pipeline import Pipeline
from app.models.task import ScheduledTask, TaskExecution
from app.services.pipeline_service import PipelineService
from datetime import datetime, timezone


@shared_task
def run_pipeline(pipeline_id: str) -> dict:
    """
    Celery task to execute a pipeline.

    Args:
        pipeline_id: UUID of pipeline to execute

    Returns:
        dict: Execution result
    """
    return asyncio.run(_execute_pipeline(pipeline_id))


@shared_task
def run_scheduled_task(task_id: str) -> dict:
    """
    Celery task to execute a scheduled task's pipeline.

    Args:
        task_id: UUID of scheduled task to execute

    Returns:
        dict: Execution result
    """
    return asyncio.run(_execute_scheduled_task(task_id))


async def _execute_pipeline(pipeline_id: str) -> dict:
    """Internal async function to execute pipeline."""
    async with AsyncSessionLocal() as db:
        # Fetch pipeline
        result = await db.execute(
            select(Pipeline).where(Pipeline.id == pipeline_id)
        )
        pipeline = result.scalar_one_or_none()

        if not pipeline:
            return {"status": "error", "error": f"Pipeline {pipeline_id} not found"}

        # Execute pipeline
        execution_result = await PipelineService.execute_pipeline(pipeline, db)

        return execution_result


async def _execute_scheduled_task(task_id: str) -> dict:
    """Internal async function to execute scheduled task."""
    async with AsyncSessionLocal() as db:
        # Fetch scheduled task
        result = await db.execute(
            select(ScheduledTask).where(ScheduledTask.id == task_id)
        )
        scheduled_task = result.scalar_one_or_none()

        if not scheduled_task:
            return {"status": "error", "error": f"ScheduledTask {task_id} not found"}

        # Create execution record
        execution = TaskExecution(
            task_id=scheduled_task.id,
            pipeline_id=scheduled_task.pipeline_id,
            status="running",
        )
        db.add(execution)
        await db.flush()

        try:
            # Fetch pipeline and execute
            pipeline_result = await db.execute(
                select(Pipeline).where(Pipeline.id == scheduled_task.pipeline_id)
            )
            pipeline = pipeline_result.scalar_one_or_none()

            if not pipeline:
                raise ValueError(f"Pipeline {scheduled_task.pipeline_id} not found")

            execution_result = await PipelineService.execute_pipeline(pipeline, db)

            # Update execution record
            execution.status = execution_result["status"]
            execution.finished_at = datetime.now(timezone.utc)
            execution.result = execution_result

            # Update scheduled task
            scheduled_task.last_run_at = datetime.now(timezone.utc)
            scheduled_task.last_status = execution_result["status"]
            if execution_result.get("error"):
                scheduled_task.last_error = execution_result["error"]

            await db.commit()

            return execution_result

        except Exception as e:
            execution.status = "failed"
            execution.finished_at = datetime.now(timezone.utc)
            execution.error = str(e)

            scheduled_task.last_run_at = datetime.now(timezone.utc)
            scheduled_task.last_status = "failed"
            scheduled_task.last_error = str(e)

            await db.commit()

            return {"status": "error", "error": str(e)}
