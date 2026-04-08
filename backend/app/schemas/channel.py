from typing import Optional, Any
from datetime import datetime
from pydantic import BaseModel


class ChannelBase(BaseModel):
    name: str
    channel_type: str
    credentials: dict[str, Any]


class ChannelCreate(ChannelBase):
    pass


class ChannelUpdate(BaseModel):
    name: Optional[str] = None
    channel_type: Optional[str] = None
    credentials: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None


class ChannelResponse(BaseModel):
    id: str
    user_id: str
    name: str
    channel_type: str
    is_active: bool
    token_expires_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ChannelTestRequest(BaseModel):
    pass
