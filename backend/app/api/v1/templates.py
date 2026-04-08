from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.models.template import ContentTemplate
from app.models.agent import AgentConfig
from app.schemas.template import (
    TemplateCreate,
    TemplateUpdate,
    TemplateResponse,
    TemplatePreviewRequest,
)
from app.api.deps import get_current_user
from app.services.content_service import ContentService

router = APIRouter(prefix="/templates", tags=["templates"])


@router.get("", response_model=list[TemplateResponse])
async def list_templates(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all templates for current user."""
    result = await db.execute(
        select(ContentTemplate).where(ContentTemplate.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=TemplateResponse)
async def create_template(
    template_data: TemplateCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new content template."""
    template = ContentTemplate(
        user_id=current_user.id,
        name=template_data.name,
        content_type=template_data.content_type,
        prompt_template=template_data.prompt_template,
        output_format=template_data.output_format,
        example_output=template_data.example_output,
    )
    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


@router.get("/{template_id}", response_model=TemplateResponse)
async def get_template(
    template_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a specific template."""
    result = await db.execute(
        select(ContentTemplate).where(
            (ContentTemplate.id == template_id)
            & (ContentTemplate.user_id == current_user.id)
        )
    )
    template = result.scalar_one_or_none()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Template not found"
        )

    return template


@router.put("/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: str,
    template_update: TemplateUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a template."""
    result = await db.execute(
        select(ContentTemplate).where(
            (ContentTemplate.id == template_id)
            & (ContentTemplate.user_id == current_user.id)
        )
    )
    template = result.scalar_one_or_none()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Template not found"
        )

    if template_update.name is not None:
        template.name = template_update.name
    if template_update.content_type is not None:
        template.content_type = template_update.content_type
    if template_update.prompt_template is not None:
        template.prompt_template = template_update.prompt_template
    if template_update.output_format is not None:
        template.output_format = template_update.output_format
    if template_update.example_output is not None:
        template.example_output = template_update.example_output
    if template_update.is_active is not None:
        template.is_active = template_update.is_active

    db.add(template)
    await db.commit()
    await db.refresh(template)
    return template


@router.delete("/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(
    template_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a template."""
    result = await db.execute(
        select(ContentTemplate).where(
            (ContentTemplate.id == template_id)
            & (ContentTemplate.user_id == current_user.id)
        )
    )
    template = result.scalar_one_or_none()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Template not found"
        )

    await db.delete(template)
    await db.commit()


@router.post("/{template_id}/preview")
async def preview_template(
    template_id: str,
    preview_data: TemplatePreviewRequest,
    agent_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Preview a template with sample data."""
    # Get template
    result = await db.execute(
        select(ContentTemplate).where(
            (ContentTemplate.id == template_id)
            & (ContentTemplate.user_id == current_user.id)
        )
    )
    template = result.scalar_one_or_none()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Template not found"
        )

    # Get agent
    agent_result = await db.execute(
        select(AgentConfig).where(
            (AgentConfig.id == agent_id) & (AgentConfig.user_id == current_user.id)
        )
    )
    agent = agent_result.scalar_one_or_none()

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
        )

    # Generate preview
    try:
        preview_content = await ContentService.generate_content(
            template, agent, preview_data.sample_data
        )
        return {"preview": preview_content}
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Preview generation failed: {str(e)}",
        )
