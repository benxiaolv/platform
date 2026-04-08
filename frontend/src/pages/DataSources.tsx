import { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, AlertCircle } from 'lucide-react'
import { datasourcesService, DataSource } from '../services/datasources'
import { formatDateTime } from '../utils/formatDate'

export const DataSources = () => {
  const [datasources, setDatasources] = useState<DataSource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    source_type: 'RSS' as const,
    config: '{}',
  })

  useEffect(() => {
    loadDatasources()
  }, [])

  const loadDatasources = async () => {
    try {
      setLoading(true)
      const data = await datasourcesService.listDatasources()
      setDatasources(data)
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : '加载数据源失败'
      setError(errorMsg)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    try {
      const config = JSON.parse(formData.config)

      if (editingId) {
        await datasourcesService.updateDatasource(editingId, {
          name: formData.name,
          source_type: formData.source_type,
          config,
        })
      } else {
        await datasourcesService.createDatasource(
          formData.name,
          formData.source_type,
          config
        )
      }

      await loadDatasources()
      setShowModal(false)
      resetForm()
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : '操作失败'
      setError(errorMsg)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('确认删除此数据源？')) return

    try {
      await datasourcesService.deleteDatasource(id)
      await loadDatasources()
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : '删除失败'
      setError(errorMsg)
    }
  }

  const handleEdit = (datasource: DataSource) => {
    setEditingId(datasource.id)
    setFormData({
      name: datasource.name,
      source_type: datasource.source_type,
      config: JSON.stringify(datasource.config, null, 2),
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      name: '',
      source_type: 'RSS',
      config: '{}',
    })
  }

  const sourceTypeLabels = {
    'RSS': 'RSS 订阅',
    'API': 'API 接口',
    'Webhook': 'Webhook',
    '手动': '手动输入',
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">数据源管理</h1>
          <p className="text-gray-600 mt-1">管理所有内容来源</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          新增数据源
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

      {/* Data Sources Table */}
      <div className="card">
        {loading ? (
          <div className="p-8 text-center text-gray-500">加载中...</div>
        ) : datasources.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 text-lg">暂无数据源</p>
            <p className="text-gray-400 text-sm mt-2">点击"新增数据源"创建第一个数据源</p>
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
                    类型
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
                {datasources.map((ds) => (
                  <tr key={ds.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">
                      {ds.name}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                        {sourceTypeLabels[ds.source_type]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {formatDateTime(ds.created_at)}
                    </td>
                    <td className="py-3 px-4 flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(ds)}
                        className="p-2 hover:bg-gray-200 rounded transition-colors"
                        title="编辑"
                      >
                        <Edit2 size={18} className="text-primary-600" />
                      </button>
                      <button
                        onClick={() => handleDelete(ds.id)}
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">
                {editingId ? '编辑数据源' : '新增数据源'}
              </h2>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="label-base">名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="请输入数据源名称"
                  className="input-base"
                  required
                />
              </div>

              <div>
                <label className="label-base">类型</label>
                <select
                  value={formData.source_type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      source_type: e.target.value as DataSource['source_type'],
                    })
                  }
                  className="input-base"
                >
                  <option value="RSS">RSS 订阅</option>
                  <option value="API">API 接口</option>
                  <option value="Webhook">Webhook</option>
                  <option value="手动">手动输入</option>
                </select>
              </div>

              <div>
                <label className="label-base">配置 (JSON)</label>
                <textarea
                  value={formData.config}
                  onChange={(e) =>
                    setFormData({ ...formData, config: e.target.value })
                  }
                  placeholder='{"url": "https://..."}'
                  className="input-base font-mono text-xs h-32"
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
