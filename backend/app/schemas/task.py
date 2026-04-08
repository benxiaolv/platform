from typing import Optional, Any
from datetime import datetime
from pydantic import BaseModel


class TaskBase(BaseModel):
    name: str
    pipeline_id: str
    cron_expression: str


class TaskCreate(TaskBase):
    pass


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    cron_expression: Optional[str] = None
    is_active: Optional[bool] = None


class TaskResponse(BaseModel):
    id: str
    user_id: str
    pipeline_id: str
    name: str
    cron_expression: str
    is_active: bool
    last_run_at: Optional[datetime]
    next_run_at: Optional[datetime]
    last_status: str
    last_error: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskExecutionResponse(BaseModel):
    id: str
    task_id: str
    pipeline_id: str
    status: str
    started_at: datetime
    finished_at: Optional[datetime]
    result: Optional[dict[str, Any]]
    error: Optional[str]

    class Config:
        from_attributes = True
