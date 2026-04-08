from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.models.channel import Channel
from app.schemas.channel import ChannelCreate, ChannelUpdate, ChannelResponse, ChannelTestRequest
from app.api.deps import get_current_user
from app.services.channel_service import ChannelService

router = APIRouter(prefix="/channels", tags=["channels"])


@router.get("", response_model=list[ChannelResponse])
async def list_channels(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all channels for current user."""
    result = await db.execute(
        select(Channel).where(Channel.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=ChannelResponse)
async def create_channel(
    channel_data: ChannelCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new channel."""
    channel = Channel(
        user_id=current_user.id,
        name=channel_data.name,
        channel_type=channel_data.channel_type,
        credentials=channel_data.credentials,
    )
    db.add(channel)
    await db.commit()
    await db.refresh(channel)
    return channel


@router.get("/{channel_id}", response_model=ChannelResponse)
async def get_channel(
    channel_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a specific channel."""
    result = await db.execute(
        select(Channel).where(
            (Channel.id == channel_id) & (Channel.user_id == current_user.id)
        )
    )
    channel = result.scalar_one_or_none()

    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found"
        )

    return channel


@router.put("/{channel_id}", response_model=ChannelResponse)
async def update_channel(
    channel_id: str,
    channel_update: ChannelUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update a channel."""
    result = await db.execute(
        select(Channel).where(
            (Channel.id == channel_id) & (Channel.user_id == current_user.id)
        )
    )
    channel = result.scalar_one_or_none()

    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found"
        )

    if channel_update.name is not None:
        channel.name = channel_update.name
    if channel_update.channel_type is not None:
        channel.channel_type = channel_update.channel_type
    if channel_update.credentials is not None:
        channel.credentials = channel_update.credentials
    if channel_update.is_active is not None:
        channel.is_active = channel_update.is_active

    db.add(channel)
    await db.commit()
    await db.refresh(channel)
    return channel


@router.delete("/{channel_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_channel(
    channel_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete a channel."""
    result = await db.execute(
        select(Channel).where(
            (Channel.id == channel_id) & (Channel.user_id == current_user.id)
        )
    )
    channel = result.scalar_one_or_none()

    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found"
        )

    await db.delete(channel)
    await db.commit()


@router.post("/{channel_id}/test")
async def test_channel(
    channel_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Test channel connection."""
    result = await db.execute(
        select(Channel).where(
            (Channel.id == channel_id) & (Channel.user_id == current_user.id)
        )
    )
    channel = result.scalar_one_or_none()

    if not channel:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Channel not found"
        )

    try:
        success = await ChannelService.test_connection(channel)
        return {
            "status": "success" if success else "failed",
            "message": "Connection successful" if success else "Connection failed",
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Connection test failed: {str(e)}",
        )
