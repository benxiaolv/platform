import api from './api'

export interface PipelineStep {
  id?: string
  step_type: 'fetch_data' | 'generate_content' | 'publish'
  config: Record<string, unknown>
}

export interface Pipeline {
  id: string
  name: string
  description: string
  pipeline_type: string
  steps: PipelineStep[]
  created_at: string
  updated_at: string
}

export interface RunResult {
  status: 'success' | 'error' | 'running'
  message: string
  data?: Record<string, unknown>
}

export const pipelinesService = {
  async listPipelines(): Promise<Pipeline[]> {
    const { data } = await api.get<Pipeline[]>('/pipelines')
    return data
  },

  async getPipeline(id: string): Promise<Pipeline> {
    const { data } = await api.get<Pipeline>(`/pipelines/${id}`)
    return data
  },

  async createPipeline(
    pipeline: Omit<Pipeline, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Pipeline> {
    const { data } = await api.post<Pipeline>('/pipelines', pipeline)
    return data
  },

  async updatePipeline(
    id: string,
    updates: Partial<Omit<Pipeline, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Pipeline> {
    const { data } = await api.put<Pipeline>(`/pipelines/${id}`, updates)
    return data
  },

  async deletePipeline(id: string): Promise<void> {
    await api.delete(`/pipelines/${id}`)
  },

  async runPipeline(id: string): Promise<RunResult> {
    const { data } = await api.post<RunResult>(`/pipelines/${id}/run`, {})
    return data
  },
}
