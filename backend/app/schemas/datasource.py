from typing import Optional, Any
from datetime import datetime
from pydantic import BaseModel


class DataSourceBase(BaseModel):
    name: str
    source_type: str  # "rss", "api", "webhook", "manual"
    config: dict[str, Any]


class DataSourceCreate(DataSourceBase):
    pass


class DataSourceUpdate(BaseModel):
    name: Optional[str] = None
    source_type: Optional[str] = None
    config: Optional[dict[str, Any]] = None
    is_active: Optional[bool] = None


class DataSourceResponse(DataSourceBase):
    id: str
    user_id: str
    is_active: bool
    last_fetched_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
