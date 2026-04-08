from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.models.datasource import DataSource
from app.schemas.datasource import (
    DataSourceCreate,
    DataSourceUpdate,
    DataSourceResponse,
)
from app.api.deps import get_current_user

router = APIRouter(prefix="/datasources", tags=["datasources"])


@router.get("", response_model=list[DataSourceResponse])
async def list_datasources(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all datasources for current user."""
    result = await db.execute(
        select(DataSource).where(DataSource.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=DataSourceResponse)
async def create_datasource(
    datasource_data: DataSourceCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new datasource."""
    datasource = DataSource(
        user_id=current_user.id,
        name=datasource_data.name,
        source_type=datasource_data.source_type,
        config=datasource_data.config,
    )
    db.add(datasource)
    await db.commit()
    await db.refresh(datasource)
    return datasource


@router.get("/{datasource_id}", response_model=DataSourceResponse)
async def get_datasource(
    datasource_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a specific datasource."""
    result = await db.execute(
        select(DataSource).where(
            (DataSource.id == datasource_id) & (DataSource.user_id == current_user.id)
        )
    )
    datasource = result.scalar_one_or_none()

    if not datasource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="DataSource not found"
        )

    return datasource


@router.put("/{datasource_id}", response_model=DataSourceResponse)
async def update_datasource(
    datasource_id: str,
    datasource_update: DataSourceUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a datasource."""
    result = await db.execute(
        select(DataSource).where(
            (DataSource.id == datasource_id) & (DataSource.user_id == current_user.id)
        )
    )
    datasource = result.scalar_one_or_none()

    if not datasource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="DataSource not found"
        )

    if datasource_update.name is not None:
        datasource.name = datasource_update.name
    if datasource_update.source_type is not None:
        datasource.source_type = datasource_update.source_type
    if datasource_update.config is not None:
        datasource.config = datasource_update.config
    if datasource_update.is_active is not None:
        datasource.is_active = datasource_update.is_active

    db.add(datasource)
    await db.commit()
    await db.refresh(datasource)
    return datasource


@router.delete("/{datasource_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_datasource(
    datasource_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a datasource."""
    result = await db.execute(
        select(DataSource).where(
            (DataSource.id == datasource_id) & (DataSource.user_id == current_user.id)
        )
    )
    datasource = result.scalar_one_or_none()

    if not datasource:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="DataSource not found"
        )

    await db.delete(datasource)
    await db.commit()
