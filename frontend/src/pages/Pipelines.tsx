import { useState, useEffect } from 'react'
import { Plus, Trash2, Play, Edit2, X, GripVertical, ChevronDown } from 'lucide-react'
import * as pipelinesApi from '../services/pipelines'
import * as datasourcesApi from '../services/datasources'
import * as agentsApi from '../services/agents'
import * as templatesApi from '../services/templates'
import * as channelsApi from '../services/channels'

interface Step {
  step_type: string
  datasource_id?: string
  agent_id?: string
  template_id?: string
  channel_id?: string
}

interface Pipeline {
  id: string
  name: string
  description?: string
  pipeline_type: string
  steps: Step[]
  is_active: boolean
  created_at: string
}

export default function Pipelines() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Pipeline | null>(null)
  const [running, setRunning] = useState<string | null>(null)

  const [dataSources, setDataSources] = useState<any[]>([])
  const [agents, setAgents] = useState<any[]>([])
  const [templatesList, setTemplatesList] = useState<any[]>([])
  const [channelsList, setChannelsList] = useState<any[]>([])

  const [form, setForm] = useState({
    name: '',
    description: '',
    pipeline_type: 'article' as string,
    steps: [] as Step[],
  })

  useEffect(() => {
    loadAll()
  }, [])

  async function loadAll() {
    setLoading(true)
    try {
      const [p, ds, ag, tp, ch] = await Promise.all([
        pipelinesApi.list(),
        datasourcesApi.list(),
        agentsApi.list(),
        templatesApi.list(),
        channelsApi.list(),
      ])
      setPipelines(p.data || p)
      setDataSources(ds.data || ds)
      setAgents(ag.data || ag)
      setTemplatesList(tp.data || tp)
      setChannelsList(ch.data || ch)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ name: '', description: '', pipeline_type: 'article', steps: [] })
    setShowModal(true)
  }

  function openEdit(p: Pipeline) {
    setEditing(p)
    setForm({
      name: p.name,
      description: p.description || '',
      pipeline_type: p.pipeline_type,
      steps: [...p.steps],
    })
    setShowModal(true)
  }

  async function handleSave() {
    try {
      if (editing) {
        await pipelinesApi.update(editing.id, form)
      } else {
        await pipelinesApi.create(form)
      }
      setShowModal(false)
      loadAll()
    } catch (e) {
      console.error(e)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('确定删除此管线？')) return
    await pipelinesApi.remove(id)
    loadAll()
  }

  async function handleRun(id: string) {
    setRunning(id)
    try {
      await pipelinesApi.run(id)
      alert('管线已触发执行！')
    } catch (e: any) {
      alert('执行失败: ' + (e.response?.data?.detail || e.message))
    }
    setRunning(null)
  }

  function addStep(type: string) {
    setForm((f) => ({
      ...f,
      steps: [...f.steps, { step_type: type }],
    }))
  }

  function updateStep(idx: number, patch: Partial<Step>) {
    setForm((f) => ({
      ...f,
      steps: f.steps.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }))
  }

  function removeStep(idx: number) {
    setForm((f) => ({
      ...f,
      steps: f.steps.filter((_, i) => i !== idx),
    }))
  }

  const stepLabels: Record<string, string> = {
    fetch_data: '采集数据',
    generate_content: '生成内容',
    publish: '发布',
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">生产管线</h1>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
        >
          <Plus size={18} /> 新建管线
        </button>
      </div>

      {pipelines.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">暂无管线</p>
          <p className="text-gray-400 mt-2">创建您的第一条内容生产管线，串联数据采集、AI 生成和自动发布</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {pipelines.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">{p.name}</h3>
                  {p.description && <p className="text-sm text-gray-500 mt-1">{p.description}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${p.pipeline_type === 'article' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                    {p.pipeline_type === 'article' ? '图文' : '视频'}
                  </span>
                  <button onClick={() => handleRun(p.id)} disabled={running === p.id} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition">
                    <Play size={16} />
                  </button>
                  <button onClick={() => openEdit(p)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDelete(p.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto py-2">
                {(p.steps || []).map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    {i > 0 && <span className="text-gray-300">→</span>}
                    <span className="px-3 py-1.5 bg-gray-100 rounded-lg text-sm text-gray-700 whitespace-nowrap">
                      {stepLabels[s.step_type] || s.step_type}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editing ? '编辑管线' : '新建管线'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">管线名称</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="例: 每日漫剧分析图文"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows={2}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">管线类型</label>
                <select
                  value={form.pipeline_type}
                  onChange={(e) => setForm((f) => ({ ...f, pipeline_type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="article">图文</option>
                  <option value="video">视频</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">管线步骤</label>
                <div className="space-y-3">
                  {form.steps.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                      <GripVertical size={16} className="text-gray-400 mt-2 flex-shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                            步骤 {idx + 1}: {stepLabels[step.step_type]}
                          </span>
                        </div>
                        {step.step_type === 'fetch_data' && (
                          <select
                            value={step.datasource_id || ''}
                            onChange={(e) => updateStep(idx, { datasource_id: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                          >
                            <option value="">选择数据源...</option>
                            {dataSources.map((ds: any) => (
                              <option key={ds.id} value={ds.id}>{ds.name}</option>
                            ))}
                          </select>
                        )}
                        {step.step_type === 'generate_content' && (
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={step.agent_id || ''}
                              onChange={(e) => updateStep(idx, { agent_id: e.target.value })}
                              className="px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                            >
                              <option value="">选择 Agent...</option>
                              {agents.map((a: any) => (
                                <option key={a.id} value={a.id}>{a.name}</option>
                              ))}
                            </select>
                            <select
                              value={step.template_id || ''}
                              onChange={(e) => updateStep(idx, { template_id: e.target.value })}
                              className="px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                            >
                              <option value="">选择模板...</option>
                              {templatesList.map((t: any) => (
                                <option key={t.id} value={t.id}>{t.name}</option>
                              ))}
                            </select>
                          </div>
                        )}
                        {step.step_type === 'publish' && (
                          <select
                            value={step.channel_id || ''}
                            onChange={(e) => updateStep(idx, { channel_id: e.target.value })}
                            className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded-lg"
                          >
                            <option value="">选择发布渠道...</option>
                            {channelsList.map((c: any) => (
                              <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                          </select>
                        )}
                      </div>
                      <button onClick={() => removeStep(idx)} className="p-1 text-red-500 hover:bg-red-50 rounded mt-1">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => addStep('fetch_data')} className="px-3 py-1.5 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition">
                    + 采集数据
                  </button>
                  <button onClick={() => addStep('generate_content')} className="px-3 py-1.5 text-sm bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition">
                    + 生成内容
                  </button>
                  <button onClick={() => addStep('publish')} className="px-3 py-1.5 text-sm bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition">
                    + 发布
                  </button>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">
                取消
              </button>
              <button onClick={handleSave} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
