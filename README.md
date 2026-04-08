# 笨小驴 (Benxiaolv) - 企业内容矩阵自动化平台

一站式 SaaS 平台，帮助企业实现内容生产、分发的全流程自动化。

## 核心功能

- **数据源管理** — 接入 RSS、API、Webhook 等多种数据源
- **AI Agent 配置** — 支持用户自带 LLM API Key（OpenAI / Anthropic / DeepSeek / 智谱 / 通义千问）
- **内容模板** — Jinja2 模板引擎，支持预览和自定义
- **生产管线** — 可视化编排「采集 → 生成 → 发布」流程
- **渠道管理** — 绑定公众号、视频号、抖音、小红书等平台
- **定时任务** — Cron 调度，全自动内容发布

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端 | FastAPI + SQLAlchemy (async) + PostgreSQL |
| 任务队列 | Celery + Redis |
| 前端 | React 18 + TypeScript + TailwindCSS + Vite |
| 部署 | Docker Compose |

## 快速开始

```bash
git clone https://github.com/benxiaolv/platform.git
cd platform
docker compose up -d --build

# 前端: http://localhost
# API:  http://localhost:8000/docs
```

## 开发环境

```bash
# 后端
cd backend
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload

# 前端
cd frontend
npm install
npm run dev
```

## 公司信息

杭州竹杖芒鞋数据科技有限公司

浙ICP备2022029249号-2
