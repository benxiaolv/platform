from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.models.user import User
from app.models.agent import AgentConfig
from app.schemas.agent import AgentCreate, AgentUpdate, AgentResponse
from app.api.deps import get_current_user
from app.utils.encryption import encrypt_string, decrypt_string

router = APIRouter(prefix="/agents", tags=["agents"])


@router.get("", response_model=list[AgentResponse])
async def list_agents(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """List all agents for current user."""
    result = await db.execute(
        select(AgentConfig).where(AgentConfig.user_id == current_user.id)
    )
    return result.scalars().all()


@router.post("", response_model=AgentResponse)
async def create_agent(
    agent_data: AgentCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Create a new agent config."""
    # Encrypt API key before storing
    encrypted_key = encrypt_string(agent_data.api_key)

    agent = AgentConfig(
        user_id=current_user.id,
        name=agent_data.name,
        llm_provider=agent_data.llm_provider,
        llm_model=agent_data.llm_model,
        api_key_encrypted=encrypted_key,
        api_base_url=agent_data.api_base_url,
        temperature=agent_data.temperature,
        max_tokens=agent_data.max_tokens,
        system_prompt=agent_data.system_prompt,
    )
    db.add(agent)
    await db.commit()
    await db.refresh(agent)
    return agent


@router.get("/{agent_id}", response_model=AgentResponse)
async def get_agent(
    agent_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Get a specific agent config."""
    result = await db.execute(
        select(AgentConfig).where(
            (AgentConfig.id == agent_id) & (AgentConfig.user_id == current_user.id)
        )
    )
    agent = result.scalar_one_or_none()

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
        )

    return agent


@router.put("/{agent_id}", response_model=AgentResponse)
async def update_agent(
    agent_id: str,
    agent_update: AgentUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Update an agent config."""
    result = await db.execute(
        select(AgentConfig).where(
            (AgentConfig.id == agent_id) & (AgentConfig.user_id == current_user.id)
        )
    )
    agent = result.scalar_one_or_none()

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
        )

    if agent_update.name is not None:
        agent.name = agent_update.name
    if agent_update.llm_provider is not None:
        agent.llm_provider = agent_update.llm_provider
    if agent_update.llm_model is not None:
        agent.llm_model = agent_update.llm_model
    if agent_update.api_key is not None:
        agent.api_key_encrypted = encrypt_string(agent_update.api_key)
    if agent_update.api_base_url is not None:
        agent.api_base_url = agent_update.api_base_url
    if agent_update.temperature is not None:
        agent.temperature = agent_update.temperature
    if agent_update.max_tokens is not None:
        agent.max_tokens = agent_update.max_tokens
    if agent_update.system_prompt is not None:
        agent.system_prompt = agent_update.system_prompt
    if agent_update.is_active is not None:
        agent.is_active = agent_update.is_active

    db.add(agent)
    await db.commit()
    await db.refresh(agent)
    return agent


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(
    agent_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Delete an agent config."""
    result = await db.execute(
        select(AgentConfig).where(
            (AgentConfig.id == agent_id) & (AgentConfig.user_id == current_user.id)
        )
    )
    agent = result.scalar_one_or_none()

    if not agent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Agent not found"
        )

    await db.delete(agent)
    await db.commit()
