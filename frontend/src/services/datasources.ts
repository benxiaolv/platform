import api from './api'

export interface DataSource {
  id: string
  name: string
  source_type: 'RSS' | 'API' | 'Webhook' | '手动'
  config: Record<string, unknown>
  created_at: string
  updated_at: string
}

export const datasourcesService = {
  async listDatasources(): Promise<DataSource[]> {
    const { data } = await api.get<DataSource[]>('/datasources')
    return data
  },

  async getDatasource(id: string): Promise<DataSource> {
    const { data } = await api.get<DataSource>(`/datasources/${id}`)
    return data
  },

  async createDatasource(
    name: string,
    source_type: DataSource['source_type'],
    config: Record<string, unknown>
  ): Promise<DataSource> {
    const { data } = await api.post<DataSource>('/datasources', {
      name,
      source_type,
      config,
    })
    return data
  },

  async updateDatasource(
    id: string,
    updates: Partial<Omit<DataSource, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<DataSource> {
    const { data } = await api.put<DataSource>(`/datasources/${id}`, updates)
    return data
  },

  async deleteDatasource(id: string): Promise<void> {
    await api.delete(`/datasources/${id}`)
  },
}
