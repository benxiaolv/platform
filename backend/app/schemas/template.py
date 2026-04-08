from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class ContentTemplateBase(BaseModel):
    name: str
    content_type: str  # "article", "video_script", "social_post"
    prompt_template: str
    output_format: str  # "html", "markdown", "json"


class TemplateCreate(ContentTemplateBase):
    example_output: Optional[str] = None


class TemplateUpdate(BaseModel):
    name: Optional[str] = None
    content_type: Optional[str] = None
    prompt_template: Optional[str] = None
    output_format: Optional[str] = None
    example_output: Optional[str] = None
    is_active: Optional[bool] = None


class TemplateResponse(ContentTemplateBase):
    id: str
    user_id: str
    example_output: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TemplatePreviewRequest(BaseModel):
    sample_data: dict
