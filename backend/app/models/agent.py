import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Float, Integer, Index
from sqlalchemy.dialects.postgresql import UUID, TEXT
from app.core.database import Base


class AgentConfig(Base):
    __tablename__ = "agent_configs"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    name = Column(String(255), nullable=False)
    llm_provider = Column(
        String(50), nullable=False
    )  # "openai", "anthropic", "deepseek", "zhipu", "qwen", "custom"
    llm_model = Column(String(255), nullable=False)  # e.g. "gpt-4o"
    api_key_encrypted = Column(String(500), nullable=False)  # encrypted at rest
    api_base_url = Column(String(500), nullable=True)  # for custom endpoints
    temperature = Column(Float, default=0.7, nullable=False)
    max_tokens = Column(Integer, default=4096, nullable=False)
    system_prompt = Column(TEXT, nullable=True)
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

    __table_args__ = (Index("ix_agent_configs_user_id", "user_id"),)
