from typing import Optional, Any
from datetime import datetime
from pydantic import BaseModel


class PipelineBase(BaseModel):
    name: str
    pipeline_type: str  # "article", "video"
    steps: list[dict[str, Any]]


class PipelineCreate(PipelineBase):
    description: Optional[str] = None


class PipelineUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    pipeline_type: Optional[str] = None
    steps: Optional[list[dict[str, Any]]] = None
    is_active: Optional[bool] = None


class PipelineResponse(BaseModel):
    id: str
    user_id: str
    name: str
    description: Optional[str]
    pipeline_type: str
    steps: list[dict[str, Any]]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PipelineRunRequest(BaseModel):
    data: Optional[dict[str, Any]] = None
