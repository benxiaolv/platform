import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID, TEXT
from app.core.database import Base


class ContentTemplate(Base):
    __tablename__ = "content_templates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    content_type = Column(
        String(50), nullable=False
    )  # "article", "video_script", "social_post"
    prompt_template = Column(TEXT, nullable=False)  # Jinja2-style template
    output_format = Column(
        String(50), nullable=False
    )  # "html", "markdown", "json"
    example_output = Column(TEXT, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    __table_args__ = (Index("ix_content_templates_user_id", "user_id"),)
