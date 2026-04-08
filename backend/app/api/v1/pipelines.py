from typing import Annotated, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.models.pipeline import Pipeline
from app.schemas.pipeline import (
    PipelineCreate,
    PipelineUpdate,
    PipelineResponse,
    PipelineRunRequest,
)
from app.api.deps import get_current_user
from app.services.pipeline_service import PipelineService
from app.tasks.pipeline_tasks import run_pipeline

router = APIRouter(prefix="/pipelines", tags=["pipelines"])


@router.get("", response_model=list[PipelineResponse])
async def list_pipelines(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all pipelines for current user."""
    result = await db.execute(
        select(Pipeline).where(Pipeline.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=PipelineResponse)
async def create_pipeline(
    pipeline_data: PipelineCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new pipeline."""
    pipeline = Pipeline(
        user_id=current_user.id,
        name=pipeline_data.name,
        description=pipeline_data.description,
        pipeline_type=pipeline_data.pipeline_type,
        steps=pipeline_data.steps,
    )
    db.add(pipeline)
    await db.commit()
    await db.refresh(pipeline)
    return pipeline


@router.get("/{pipeline_id}", response_model=PipelineResponse)
async def get_pipeline(
    pipeline_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a specific pipeline."""
    result = await db.execute(
        select(Pipeline).where(
            (Pipeline.id == pipeline_id) & (Pipeline.user_id == current_user.id)
        )
    )
    pipeline = result.scalar_one_or_none()

    if not pipeline:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline not found"
        )

    return pipeline


@router.put("/{pipeline_id}", response_model=PipelineResponse)
async def update_pipeline(
    pipeline_id: str,
    pipeline_update: PipelineUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a pipeline."""
    result = await db.execute(
        select(Pipeline).where(
            (Pipeline.id == pipeline_id) & (Pipeline.user_id == current_user.id)
        )
    )
    pipeline = result.scalar_one_or_none()

    if not pipeline:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline not found"
        )

    if pipeline_update.name is not None:
        pipeline.name = pipeline_update.name
    if pipeline_update.description is not None:
        pipeline.description = pipeline_update.description
    if pipeline_update.pipeline_type is not None:
        pipeline.pipeline_type = pipeline_update.pipeline_type
    if pipeline_update.steps is not None:
        pipeline.steps = pipeline_update.steps
    if pipeline_update.is_active is not None:
        pipeline.is_active = pipeline_update.is_active

    db.add(pipeline)
    await db.commit()
    await db.refresh(pipeline)
    return pipeline


@router.delete("/{pipeline_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_pipeline(
    pipeline_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a pipeline."""
    result = await db.execute(
        select(Pipeline).where(
            (Pipeline.id == pipeline_id) & (Pipeline.user_id == current_user.id)
        )
    )
    pipeline = result.scalar_one_or_none()

    if not pipeline:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline not found"
        )

    await db.delete(pipeline)
    await db.commit()


@router.post("/{pipeline_id}/run")
async def run_pipeline_manually(
    pipeline_id: str,
    run_data: PipelineRunRequest,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Manually trigger a pipeline execution."""
    # Verify pipeline belongs to user
    result = await db.execute(
        select(Pipeline).where(
            (Pipeline.id == pipeline_id) & (Pipeline.user_id == current_user.id)
        )
    )
    pipeline = result.scalar_one_or_none()

    if not pipeline:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Pipeline not found"
        )

    # Execute pipeline (async via Celery or directly)
    try:
        execution_result = await PipelineService.execute_pipeline(
            pipeline, db, run_data.data
        )
        return {
            "status": "success",
            "message": "Pipeline execution initiated",
            "result": execution_result,
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Pipeline execution failed: {str(e)}",
        )
