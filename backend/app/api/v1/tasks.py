from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.models.task import ScheduledTask, TaskExecution
from app.schemas.task import TaskCreate, TaskUpdate, TaskResponse, TaskExecutionResponse
from app.api.deps import get_current_user
from app.tasks.pipeline_tasks import run_scheduled_task

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskResponse])
async def list_tasks(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all scheduled tasks for current user."""
    result = await db.execute(
        select(ScheduledTask).where(ScheduledTask.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=TaskResponse)
async def create_task(
    task_data: TaskCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new scheduled task."""
    task = ScheduledTask(
        user_id=current_user.id,
        pipeline_id=task_data.pipeline_id,
        name=task_data.name,
        cron_expression=task_data.cron_expression,
    )
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@router.get("/{task_id}", response_model=TaskResponse)
async def get_task(
    task_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a specific scheduled task."""
    result = await db.execute(
        select(ScheduledTask).where(
            (ScheduledTask.id == task_id) & (ScheduledTask.user_id == current_user.id)
        )
    )
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found"
        )

    return task


@router.put("/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: str,
    task_update: TaskUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a scheduled task."""
    result = await db.execute(
        select(ScheduledTask).where(
            (ScheduledTask.id == task_id) & (ScheduledTask.user_id == current_user.id)
        )
    )
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found"
        )

    if task_update.name is not None:
        task.name = task_update.name
    if task_update.cron_expression is not None:
        task.cron_expression = task_update.cron_expression
    if task_update.is_active is not None:
        task.is_active = task_update.is_active

    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_task(
    task_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a scheduled task."""
    result = await db.execute(
        select(ScheduledTask).where(
            (ScheduledTask.id == task_id) & (ScheduledTask.user_id == current_user.id)
        )
    )
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found"
        )

    await db.delete(task)
    await db.commit()


@router.get("/{task_id}/executions", response_model=list[TaskExecutionResponse])
async def get_task_executions(
    task_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: int = 50,
):
    """Get execution history for a task."""
    # Verify task belongs to user
    task_result = await db.execute(
        select(ScheduledTask).where(
            (ScheduledTask.id == task_id) & (ScheduledTask.user_id == current_user.id)
        )
    )
    task = task_result.scalar_one_or_none()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found"
        )

    # Get executions
    result = await db.execute(
        select(TaskExecution)
        .where(TaskExecution.task_id == task_id)
        .order_by(TaskExecution.started_at.desc())
        .limit(limit)
    )
    executions = result.scalars().all()

    return executions


@router.post("/{task_id}/run")
async def run_task_manually(
    task_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Manually trigger a scheduled task."""
    result = await db.execute(
        select(ScheduledTask).where(
            (ScheduledTask.id == task_id) & (ScheduledTask.user_id == current_user.id)
        )
    )
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Task not found"
        )

    # Queue task execution via Celery
    try:
        run_scheduled_task.delay(str(task_id))
        return {
            "status": "queued",
            "message": "Task execution queued",
            "task_id": str(task_id),
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to queue task: {str(e)}",
        )
