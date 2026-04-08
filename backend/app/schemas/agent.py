from typing import Optional
from datetime import datetime
from pydantic import BaseModel


class AgentConfigBase(BaseModel):
    name: str
    llm_provider: str
    llm_model: str
    api_key_encrypted: str
    temperature: float = 0.7
    max_tokens: int = 4096


class AgentCreate(BaseModel):
    name: str
    llm_provider: str
    llm_model: str
    api_key: str  # plain key, will be encrypted before storing
    api_base_url: Optional[str] = None
    temperature: float = 0.7
    max_tokens: int = 4096
    system_prompt: Optional[str] = None


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    llm_provider: Optional[str] = None
    llm_model: Optional[str] = None
    api_key: Optional[str] = None
    api_base_url: Optional[str] = None
    temperature: Optional[float] = None
    max_tokens: Optional[int] = None
    system_prompt: Optional[str] = None
    is_active: Optional[bool] = None


class AgentResponse(BaseModel):
    id: str
    user_id: str
    name: str
    llm_provider: str
    llm_model: str
    api_base_url: Optional[str]
    temperature: float
    max_tokens: int
    system_prompt: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
