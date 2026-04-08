import api from './api'

export interface Agent {
  id: string
  name: string
  llm_provider: string
  llm_model: string
  api_key: string
  api_base_url?: string
  temperature: number
  max_tokens: number
  system_prompt: string
  created_at: string
  updated_at: string
}

export const agentsService = {
  async listAgents(): Promise<Agent[]> {
    const { data } = await api.get<Agent[]>('/agents')
    return data
  },

  async getAgent(id: string): Promise<Agent> {
    const { data } = await api.get<Agent>(`/agents/${id}`)
    return data
  },

  async createAgent(
    agent: Omit<Agent, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Agent> {
    const { data } = await api.post<Agent>('/agents', agent)
    return data
  },

  async updateAgent(
    id: string,
    updates: Partial<Omit<Agent, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Agent> {
    const { data } = await api.put<Agent>(`/agents/${id}`, updates)
    return data
  },

  async deleteAgent(id: string): Promise<void> {
    await api.delete(`/agents/${id}`)
  },
}
