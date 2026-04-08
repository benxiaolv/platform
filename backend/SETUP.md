# Benxiaolv Backend Setup Guide

## Project Overview

Benxiaolv (笨小驴) is an enterprise content matrix automation platform built with:
- **FastAPI** - Modern async Python web framework
- **SQLAlchemy 2.0** - Async ORM
- **PostgreSQL** - Primary database
- **Redis** - Caching and Celery broker
- **Celery** - Asynchronous task queue
- **Alembic** - Database migrations

## Project Structure

```
backend/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── auth.py           # Authentication endpoints
│   │       ├── datasources.py    # Data source CRUD
│   │       ├── agents.py         # LLM agent config CRUD
│   │       ├── templates.py      # Content template CRUD
│   │       ├── pipelines.py      # Pipeline CRUD and execution
│   │       ├── channels.py       # Publishing channel CRUD
│   │       └── tasks.py          # Scheduled task CRUD
│   ├── core/
│   │   ├── config.py             # Settings from .env
│   │   ├── database.py           # SQLAlchemy async setup
│   │   └── security.py           # JWT and password utilities
│   ├── models/                   # SQLAlchemy ORM models
│   ├── schemas/                  # Pydantic request/response schemas
│   ├── services/                 # Business logic services
│   ├── tasks/                    # Celery async tasks
│   ├── utils/                    # Encryption and utilities
│   └── main.py                   # FastAPI app entry point
├── alembic/                      # Database migrations
├── requirements.txt
├── Dockerfile
├── .env.example
└── SETUP.md
```

## Prerequisites

1. Python 3.11+
2. PostgreSQL 12+
3. Redis 6+
4. pip/virtualenv

## Installation

### 1. Clone and Setup Virtual Environment

```bash
cd /sessions/sleepy-relaxed-cannon/platform/backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and configure:
- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `SECRET_KEY`: Random string for JWT signing (generate with: `openssl rand -hex 32`)
- `WECHAT_APP_ID`, `WECHAT_APP_SECRET`: Optional WeChat OAuth credentials
- LLM provider endpoints (OpenAI, Anthropic, Deepseek, Zhipu, Qwen)

### 4. Database Setup

Initialize the database and run migrations:

```bash
# Create initial migration
alembic revision --autogenerate -m "Initial schema"

# Run migrations
alembic upgrade head
```

### 5. Start Services

#### Terminal 1: FastAPI Server

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at `http://localhost:8000`
- OpenAPI docs: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

#### Terminal 2: Celery Worker

```bash
celery -A app.tasks.celery_app worker --loglevel=info
```

#### Terminal 3: Celery Beat (for scheduled tasks)

```bash
celery -A app.tasks.celery_app beat --loglevel=info
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login and get JWT token
- `GET /api/v1/auth/me` - Get current user
- `PUT /api/v1/auth/me` - Update current user

### Data Sources
- `GET /api/v1/datasources` - List user's data sources
- `POST /api/v1/datasources` - Create new data source
- `GET /api/v1/datasources/{id}` - Get specific data source
- `PUT /api/v1/datasources/{id}` - Update data source
- `DELETE /api/v1/datasources/{id}` - Delete data source

### LLM Agents
- `GET /api/v1/agents` - List user's agents
- `POST /api/v1/agents` - Create new agent
- `GET /api/v1/agents/{id}` - Get specific agent
- `PUT /api/v1/agents/{id}` - Update agent
- `DELETE /api/v1/agents/{id}` - Delete agent

### Content Templates
- `GET /api/v1/templates` - List user's templates
- `POST /api/v1/templates` - Create new template
- `GET /api/v1/templates/{id}` - Get specific template
- `PUT /api/v1/templates/{id}` - Update template
- `DELETE /api/v1/templates/{id}` - Delete template
- `POST /api/v1/templates/{id}/preview` - Preview template with sample data

### Pipelines
- `GET /api/v1/pipelines` - List user's pipelines
- `POST /api/v1/pipelines` - Create new pipeline
- `GET /api/v1/pipelines/{id}` - Get specific pipeline
- `PUT /api/v1/pipelines/{id}` - Update pipeline
- `DELETE /api/v1/pipelines/{id}` - Delete pipeline
- `POST /api/v1/pipelines/{id}/run` - Manually trigger pipeline

### Publishing Channels
- `GET /api/v1/channels` - List user's channels
- `POST /api/v1/channels` - Create new channel
- `GET /api/v1/channels/{id}` - Get specific channel
- `PUT /api/v1/channels/{id}` - Update channel
- `DELETE /api/v1/channels/{id}` - Delete channel
- `POST /api/v1/channels/{id}/test` - Test channel connection

### Scheduled Tasks
- `GET /api/v1/tasks` - List user's tasks
- `POST /api/v1/tasks` - Create new scheduled task
- `GET /api/v1/tasks/{id}` - Get specific task
- `PUT /api/v1/tasks/{id}` - Update task
- `DELETE /api/v1/tasks/{id}` - Delete task
- `GET /api/v1/tasks/{id}/executions` - Get execution history
- `POST /api/v1/tasks/{id}/run` - Manually trigger task

## Data Models

### User
- id (UUID)
- email (unique, indexed)
- hashed_password
- nickname, company_name
- is_active, is_superuser
- created_at, updated_at

### DataSource
- id (UUID)
- user_id (FK)
- name, source_type (rss, api, webhook, manual)
- config (JSON)
- is_active, last_fetched_at
- created_at, updated_at

### AgentConfig
- id (UUID)
- user_id (FK)
- name, llm_provider (openai, anthropic, deepseek, etc.)
- llm_model (e.g., gpt-4o)
- api_key_encrypted (encrypted at rest)
- api_base_url, temperature, max_tokens, system_prompt
- is_active, created_at, updated_at

### ContentTemplate
- id (UUID)
- user_id (FK)
- name, content_type (article, video_script, social_post)
- prompt_template (Jinja2), output_format (html, markdown, json)
- example_output, is_active
- created_at, updated_at

### Pipeline
- id (UUID)
- user_id (FK)
- name, description, pipeline_type (article, video)
- steps (JSON array with step configurations)
- is_active, created_at, updated_at

### Channel
- id (UUID)
- user_id (FK)
- name, channel_type (wechat_mp, wechat_video, douyin, xiaohongshu, custom_webhook)
- credentials (JSON, encrypted)
- is_active, token_expires_at
- created_at, updated_at

### ScheduledTask
- id (UUID)
- user_id (FK), pipeline_id (FK)
- name, cron_expression
- is_active, last_run_at, next_run_at
- last_status (pending, running, success, failed)
- last_error, created_at, updated_at

### TaskExecution
- id (UUID)
- task_id (FK), pipeline_id (FK)
- status (running, success, failed)
- started_at, finished_at
- result (JSON), error

## Key Features

### 1. Multi-Provider LLM Support
Supports: OpenAI, Anthropic (Claude), Deepseek, Zhipu (GLM), Alibaba Qwen, and custom endpoints
API keys encrypted at rest using Fernet encryption

### 2. Data Source Integration
- RSS feeds
- REST APIs (GET/POST)
- Webhooks
- Manual data input

### 3. Content Generation Pipeline
- Fetch data from sources
- Render Jinja2 templates with data
- Call LLM for content generation
- Publish to multiple channels

### 4. Multi-Channel Publishing
- WeChat Official Account (MP)
- WeChat Video Account
- Douyin (TikTok China)
- Xiaohongshu
- Custom webhooks

### 5. Scheduling & Automation
- Cron-based scheduling via Celery Beat
- Manual pipeline triggering
- Execution history tracking

## Security

1. **Password Hashing**: bcrypt via passlib
2. **JWT Authentication**: HS256 signed tokens
3. **API Key Encryption**: Fernet encryption at rest
4. **CORS**: Enabled for all origins (configure in production)
5. **User Isolation**: All data scoped to authenticated user

## Docker Deployment

Build and run with Docker:

```bash
# Build image
docker build -t benxiaolv-backend .

# Run container
docker run -p 8000:8000 \
  -e DATABASE_URL=postgresql+asyncpg://user:pass@db:5432/benxiaolv \
  -e REDIS_URL=redis://redis:6379/0 \
  -e SECRET_KEY=your-secret-key \
  benxiaolv-backend
```

## Environment Variables

See `.env.example` for all available configuration options:

| Variable | Default | Description |
|----------|---------|-------------|
| PROJECT_NAME | 笨小驴 | Project name |
| API_V1_STR | /api/v1 | API version prefix |
| DATABASE_URL | postgresql+asyncpg://... | PostgreSQL connection |
| REDIS_URL | redis://localhost:6379/0 | Redis connection |
| SECRET_KEY | (random) | JWT secret key |
| ACCESS_TOKEN_EXPIRE_MINUTES | 10080 | Token expiry (7 days) |
| WECHAT_APP_ID | (empty) | Optional WeChat OAuth |
| WECHAT_APP_SECRET | (empty) | Optional WeChat OAuth |

## Development

### Testing
```bash
pip install pytest pytest-asyncio
pytest
```

### Code Formatting
```bash
pip install black isort
black .
isort .
```

### Type Checking
```bash
pip install mypy
mypy app/
```

## Troubleshooting

### Database Connection Issues
- Ensure PostgreSQL is running
- Check DATABASE_URL in .env
- Verify user permissions

### Redis Connection Issues
- Ensure Redis is running on specified host/port
- Check REDIS_URL in .env

### Alembic Migration Issues
```bash
# Reset migrations (development only)
alembic stamp base
alembic upgrade head
```

## License

Proprietary - Benxiaolv Platform
