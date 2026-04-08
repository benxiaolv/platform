import { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, AlertCircle } from 'lucide-react'
import { agentsService, Agent } from '../services/agents'
import { formatDateTime } from '../utils/formatDate'

export const Agents = () => {
  const [agents, setAgents] = useState<Agent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    llm_provider: 'openai',
    llm_model: 'gpt-4',
    api_key: '',
    api_base_url: '',
    temperature: 0.7,
    max_tokens: 2000,
    system_prompt: '',
  })

  useEffect(() => {
    loadAgents()
  }, [])

  const loadAgents = async () => {
    try {
      setLoading(true)
      const data = await agentsService.listAgents()
      setAgents(data)
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '加载 Agent 失败'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    try {
      if (editingId) {
        await agentsService.updateAgent(editingId, formData)
      } else {
        await agentsService.createAgent(formData)
      }

      await loadAgents()
      setShowModal(false)
      resetForm()
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '操作失败'
      setError(errorMsg)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('确认删除此 Agent？')) return

    try {
      await agentsService.deleteAgent(id)
      await loadAgents()
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '删除失败'
      setError(errorMsg)
    }
  }

  const handleEdit = (agent: Agent) => {
    setEditingId(agent.id)
    setFormData({
      name: agent.name,
      llm_provider: agent.llm_provider,
      llm_model: agent.llm_model,
      api_key: agent.api_key,
      api_base_url: agent.api_base_url || '',
      temperature: agent.temperature,
      max_tokens: agent.max_tokens,
      system_prompt: agent.system_prompt,
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      name: '',
      llm_provider: 'openai',
      llm_model: 'gpt-4',
      api_key: '',
      api_base_url: '',
      temperature: 0.7,
      max_tokens: 2000,
      system_prompt: '',
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Agent 管理</h1>
          <p className="text-gray-600 mt-1">配置和管理 LLM Agent</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          新增 Agent
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="card bg-red-50 border-red-200 p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-red-900">错误</h3>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Agents Table */}
      <div className="card">
        {loading ? (
          <div className="p-8 text-center text-gray-500">加载中...</div>
        ) : agents.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 text-lg">暂无 Agent</p>
            <p className="text-gray-400 text-sm mt-2">点击"新增 Agent"创建第一个 Agent</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    名称
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    LLM 提供商
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    模型
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    温度
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    创建时间
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {agents.map((agent) => (
                  <tr key={agent.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">
                      {agent.name}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {agent.llm_provider}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {agent.llm_model}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {agent.temperature}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {formatDateTime(agent.created_at)}
                    </td>
                    <td className="py-3 px-4 flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(agent)}
                        className="p-2 hover:bg-gray-200 rounded transition-colors"
                        title="编辑"
                      >
                        <Edit2 size={18} className="text-primary-600" />
                      </button>
                      <button
                        onClick={() => handleDelete(agent.id)}
                        className="p-2 hover:bg-gray-200 rounded transition-colors"
                        title="删除"
                      >
                        <Trash2 size={18} className="text-red-600" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full my-8">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingId ? '编辑 Agent' : '新增 Agent'}
              </h2>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-96 overflow-y-auto">
              <div>
                <label className="label-base">名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="例：GPT-4 内容生成"
                  className="input-base"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-base">LLM 提供商</label>
                  <input
                    type="text"
                    value={formData.llm_provider}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        llm_provider: e.target.value,
                      })
                    }
                    placeholder="例：openai"
                    className="input-base"
                    required
                  />
                </div>
                <div>
                  <label className="label-base">模型</label>
                  <input
                    type="text"
                    value={formData.llm_model}
                    onChange={(e) =>
                      setFormData({ ...formData, llm_model: e.target.value })
                    }
                    placeholder="例：gpt-4"
                    className="input-base"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-base">API 密钥</label>
                <input
                  type="password"
                  value={formData.api_key}
                  onChange={(e) =>
                    setFormData({ ...formData, api_key: e.target.value })
                  }
                  placeholder="sk-..."
                  className="input-base"
                  required
                />
              </div>

              <div>
                <label className="label-base">API 基础 URL (可选)</label>
                <input
                  type="text"
                  value={formData.api_base_url}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      api_base_url: e.target.value,
                    })
                  }
                  placeholder="https://api.openai.com/v1"
                  className="input-base"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-base">温度 ({formData.temperature})</label>
                  <input
                    type="range"
                    min="0"
                    max="2"
                    step="0.1"
                    value={formData.temperature}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        temperature: parseFloat(e.target.value),
                      })
                    }
                    className="w-full"
                  />
                </div>
                <div>
                  <label className="label-base">最大令牌数</label>
                  <input
                    type="number"
                    value={formData.max_tokens}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        max_tokens: parseInt(e.target.value),
                      })
                    }
                    placeholder="2000"
                    className="input-base"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-base">系统提示词</label>
                <textarea
                  value={formData.system_prompt}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      system_prompt: e.target.value,
                    })
                  }
                  placeholder="你是一个专业的内容创作者..."
                  className="input-base h-24"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 btn-secondary"
                >
                  取消
                </button>
                <button type="submit" className="flex-1 btn-primary">
                  {editingId ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
