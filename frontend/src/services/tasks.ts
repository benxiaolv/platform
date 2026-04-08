import api from './api'

export interface Task {
  id: string
  name: string
  pipeline_id: string
  cron_expression: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface TaskExecution {
  id: string
  task_id: string
  status: 'pending' | 'running' | 'success' | 'error'
  started_at: string
  finished_at?: string
  error?: string
}

export const tasksService = {
  async listTasks(): Promise<Task[]> {
    const { data } = await api.get<Task[]>('/tasks')
    return data
  },

  async getTask(id: string): Promise<Task> {
    const { data } = await api.get<Task>(`/tasks/${id}`)
    return data
  },

  async createTask(
    task: Omit<Task, 'id' | 'created_at' | 'updated_at'>
  ): Promise<Task> {
    const { data } = await api.post<Task>('/tasks', task)
    return data
  },

  async updateTask(
    id: string,
    updates: Partial<Omit<Task, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<Task> {
    const { data } = await api.put<Task>(`/tasks/${id}`, updates)
    return data
  },

  async deleteTask(id: string): Promise<void> {
    await api.delete(`/tasks/${id}`)
  },

  async listExecutions(taskId: string): Promise<TaskExecution[]> {
    const { data } = await api.get<TaskExecution[]>(
      `/tasks/${taskId}/executions`
    )
    return data
  },
}
