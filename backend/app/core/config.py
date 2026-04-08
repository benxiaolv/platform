import secrets
from typing import Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "笨小驴"
    API_V1_STR: str = "/api/v1"

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://benxiaolv:benxiaolv@localhost:5432/benxiaolv"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/0"

    # JWT
    SECRET_KEY: str = secrets.token_urlsafe(32)
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    ALGORITHM: str = "HS256"

    # WeChat OAuth (optional)
    WECHAT_APP_ID: Optional[str] = None
    WECHAT_APP_SECRET: Optional[str] = None

    # LLM Endpoints (with sensible defaults for common providers)
    OPENAI_API_BASE: str = "https://api.openai.com/v1"
    ANTHROPIC_API_BASE: str = "https://api.anthropic.com/v1"
    DEEPSEEK_API_BASE: str = "https://api.deepseek.com"
    ZHIPU_API_BASE: str = "https://open.bigmodel.cn/api/paas/v4"
    QWEN_API_BASE: str = "https://dashscope.aliyuncs.com/api/v1"

    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()
