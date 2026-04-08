from celery import Celery
from app.core.config import settings

# Create Celery app
celery_app = Celery(
    "benxiaolv",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
)
