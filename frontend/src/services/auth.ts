import api from './api'

export interface User {
  id: string
  email: string
  nickname: string
  company_name?: string
  created_at: string
  updated_at: string
}

export interface LoginResponse {
  token: string
  user: User
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', {
      email,
      password,
    })
    return data
  },

  async register(
    email: string,
    password: string,
    nickname: string,
    company_name?: string
  ): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/register', {
      email,
      password,
      nickname,
      company_name,
    })
    return data
  },

  async getMe(): Promise<User> {
    const { data } = await api.get<User>('/auth/me')
    return data
  },

  async updateMe(userData: Partial<User>): Promise<User> {
    const { data } = await api.put<User>('/auth/me', userData)
    return data
  },
}
