import api from './api'

export interface Channel {
  id: string
  name: string
  channel_type: 'wechat_mp' | 'weibo' | 'douyin' | 'bilibili' | 'custom'
  credentials: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface TestResult {
  success: boolean
  message: string
}

export const channelsService = {
  async listChannels(): Promise<Channel[]> {
    const { data } = await api.get<Channel[]>('/channels')
    return data
  },

  async getChannel(id: string): Promise<Channel> {
    const { data } = await api.get<Channel>(`/channels/${id}`)
    return data
  },

  async createChannel(
    channel: Omit<Channel, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Channel> {
    const { data } = await api.post<Channel>('/channels', channel)
    return data
  },

  async updateChannel(
    id: string,
    updates: Partial<Omit<Channel, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Channel> {
    const { data } = await api.put<Channel>(`/channels/${id}`, updates)
    return data
  },

  async deleteChannel(id: string): Promise<void> {
    await api.delete(`/channels/${id}`)
  },

  async testChannel(id: string): Promise<TestResult> {
    const { data } = await api.post<TestResult>(`/channels/${id}/test`, {})
    return data
  },
}
