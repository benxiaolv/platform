import api from './api'

export interface Template {
  id: string
  name: string
  content_type: string
  prompt_template: string
  output_format: string
  created_at: string
  updated_at: string
}

export interface PreviewResult {
  result: string
  error?: string
}

export const templatesService = {
  async listTemplates(): Promise<Template[]> {
    const { data } = await api.get<Template[]>('/templates')
    return data
  },

  async getTemplate(id: string): Promise<Template> {
    const { data } = await api.get<Template>(`/templates/${id}`)
    return data
  },

  async createTemplate(
    template: Omit<Template, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Template> {
    const { data } = await api.post<Template>('/templates', template)
    return data
  },

  async updateTemplate(
    id: string,
    updates: Partial<Omit<Template, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Template> {
    const { data } = await api.put<Template>(`/templates/${id}`, updates)
    return data
  },

  async deleteTemplate(id: string): Promise<void> {
    await api.delete(`/templates/${id}`)
  },

  async previewTemplate(
    id: string,
    sample_data: Record<string, unknown>
  ): Promise<PreviewResult> {
    const { data } = await api.post<PreviewResult>(
      `/templates/${id}/preview`,
      sample_data
    )
    return data
  },
}
