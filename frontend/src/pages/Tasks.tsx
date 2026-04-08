import { useState, useEffect } from 'react'
import { Plus, Trash2, Edit2, X, Clock, CheckCircle, XCircle, Loader } from 'lucide-react'
import * as tasksApi from '../services/tasks'
import * as pipelinesApi from '../services/pipelines'
import { formatDate } from '../utils/formatDate'

interface Task {
  id: string
  name: string
  pipeline_id: string
  cron_expression: string
  is_active: boolean
  last_run_at?: string
  next_run_at?: string
  last_status?: string
  last_error?: string
  created_at: string
}

interface Execution {
  id: string
  task_id: string
  status: string
  started_at: string
  finished_at?: string
  error?: string
}

const cronPresets = [
  { label: '每天 8:00', value: '0 8 * * *' },
  { label: '每天 12:00', value: '0 12 * * *' },
  { label: '每天 18:00', value: '0 18 * * *' },
  { label: '工作日 9:00', value: '0 9 * * 1-5' },
  { label: '每小时', value: '0 * * * *' },
  { label: '每周一 9:00', value: '0 9 * * 1' },
]

function describeCron(expr: string): string {
  const preset = cronPresets.find((p) => p.value === expr)
  if (preset) return preset.label
  const parts = expr.split(' ')
  if (parts.length !== 5) return expr
  const [min, hour, , , dow] = parts
  if (dow === '1-5' && hour !== '*') return `工作日 ${hour}:${min.padStart(2, '0')}`
  if (dow === '*' && hour !== '*') return `每天 ${hour}:${min.padStart(2, '0')}`
  if (hour === '*') return `每小时第 ${min} 分`
  return expr
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [pipelines, setPipelines] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [executions, setExecutions] = useState<Execution[]>([])
  const [showExec, setShowExec] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    pipeline_id: '',
    cron_expression: '0 8 * * *',
    is_active: true,
  })

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    try {
      const [t, p] = await Promise.all([tasksApi.list(), pipelinesApi.list()])
      setTasks(t.data || t)
      setPipelines(p.data || p)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ name: '', pipeline_id: '', cron_expression: '0 8 * * *', is_active: true })
    setShowModal(true)
  }

  function openEdit(t: Task) {
    setEditing(t)
    setForm({
      name: t.name,
      pipeline_id: t.pipeline_id,
      cron_expression: t.cron_expression,
      is_active: t.is_active,
    })
    setShowModal(true)
  }

  async function handleSave() {
    try {
      if (editing) {
        await tasksApi.update(editing.id, form)
      } else {
        await tasksApi.create(form)
      }
      setShowModal(false)
      loadAll()
    } catch (e) { console.error(e) }
  }

  async function handleDelete(id: string) {
    if (!confirm('确定删除此任务？')) return
    await tasksApi.remove(id)
    loadAll()
  }

  async function toggleActive(t: Task) {
    await tasksApi.update(t.id, { is_active: !t.is_active })
    loadAll()
  }

  async function viewExecutions(taskId: string) {
    setShowExec(taskId)
    try {
      const res = await tasksApi.executions(taskId)
      setExecutions(res.data || res)
    } catch (e) { console.error(e) }
  }

  function pipelineName(id: string) {
    return pipelines.find((p: any) => p.id === id)?.name || id
  }

  const statusIcons: Record<string, React.ReactNode> = {
    success: <CheckCircle size={16} className="text-green-500" />,
    failed: <XCircle size={16} className="text-red-500" />,
    running: <Loader size={16} className="text-blue-500 animate-spin" />,
    pending: <Clock size={16} className="text-gray-400" />,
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
        <h1 className="text-2xl font-bold text-gray-900">定时任务</h1>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
          <Plus size={18} /> 新建任务
        </button>
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">暂无定时任务</p>
          <p className="text-gray-400 mt-2">设置定时任务，让管线按计划自动执行</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">任务名称</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">管线</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">执行周期</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">状态</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase">上次执行</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-gray-500 uppercase">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-5 py-4 font-medium text-gray-900">{t.name}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">{pipelineName(t.pipeline_id)}</td>
                  <td className="px-5 py-4 text-sm text-gray-600">
                    <span className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded text-xs">{describeCron(t.cron_expression)}</span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => toggleActive(t)}
                      className={`px-3 py-1 rounded-full text-xs font-medium ${t.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                    >
                      {t.is_active ? '运行中' : '已暂停'}
                    </button>
                  </td>
                  <td className="px-5 py-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      {t.last_status && statusIcons[t.last_status]}
                      {t.last_run_at ? formatDate(t.last_run_at) : '-'}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => viewExecutions(t.id)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="执行记录">
                        <Clock size={16} />
                      </button>
                      <button onClick={() => openEdit(t)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition">
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDelete(t.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editing ? '编辑任务' : '新建任务'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">任务名称</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="例: 每日自动发文"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">执行管线</label>
                <select
                  value={form.pipeline_id}
                  onChange={(e) => setForm((f) => ({ ...f, pipeline_id: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="">选择管线...</option>
                  {pipelines.map((p: any) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">执行周期</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {cronPresets.map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setForm((f) => ({ ...f, cron_expression: p.value }))}
                      className={`px-3 py-1 rounded-lg text-sm border transition ${
                        form.cron_expression === p.value
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <input
                  value={form.cron_expression}
                  onChange={(e) => setForm((f) => ({ ...f, cron_expression: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono text-sm"
                  placeholder="Cron 表达式 (分 时 日 月 周)"
                />
                <p className="text-xs text-gray-500 mt-1">当前: {describeCron(form.cron_expression)}</p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label className="text-sm text-gray-700">创建后立即启用</label>
              </div>
            </div>
            <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">取消</button>
              <button onClick={handleSave} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">保存</button>
            </div>
          </div>
        </div>
      )}

      {/* Execution History Modal */}
      {showExec && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[80vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">执行记录</h2>
              <button onClick={() => setShowExec(null)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
            </div>
            {executions.length === 0 ? (
              <p className="text-center text-gray-500 py-8">暂无执行记录</p>
            ) : (
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">状态</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">开始时间</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">结束时间</th>
                    <th className="text-left px-4 py-2 text-xs font-medium text-gray-500">错误信息</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {executions.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-3 flex items-center gap-1">
                        {statusIcons[e.status]}
                        <span className="text-sm">{e.status}</span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDate(e.started_at)}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{e.finished_at ? formatDate(e.finished_at) : '-'}</td>
                      <td className="px-4 py-3 text-sm text-red-500 max-w-xs truncate">{e.error || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
