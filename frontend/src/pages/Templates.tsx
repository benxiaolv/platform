import { useEffect, useState } from 'react'
import { Plus, Edit2, Trash2, AlertCircle, Eye } from 'lucide-react'
import { templatesService, Template } from '../services/templates'
import { formatDateTime } from '../utils/formatDate'

export const Templates = () => {
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewResult, setPreviewResult] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    content_type: 'article',
    prompt_template: '',
    output_format: 'text',
  })

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
    try {
      setLoading(true)
      const data = await templatesService.listTemplates()
      setTemplates(data)
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : '加载模板失败'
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
        await templatesService.updateTemplate(editingId, formData)
      } else {
        await templatesService.createTemplate(formData)
      }

      await loadTemplates()
      setShowModal(false)
      resetForm()
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '操作失败'
      setError(errorMsg)
    }
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('确认删除此模板？')) return

    try {
      await templatesService.deleteTemplate(id)
      await loadTemplates()
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '删除失败'
      setError(errorMsg)
    }
  }

  const handleEdit = (template: Template) => {
    setEditingId(template.id)
    setFormData({
      name: template.name,
      content_type: template.content_type,
      prompt_template: template.prompt_template,
      output_format: template.output_format,
    })
    setShowModal(true)
  }

  const handlePreview = async () => {
    if (!editingId) return

    try {
      setPreviewLoading(true)
      const sampleData = {
        title: '示例标题',
        description: '这是一个示例描述',
        content: '这是示例内容',
      }
      const result = await templatesService.previewTemplate(editingId, sampleData)
      setPreviewResult(result.result || result.error || '预览失败')
      setShowPreview(true)
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : '预览失败'
      setPreviewResult(`错误: ${errorMsg}`)
      setShowPreview(true)
    } finally {
      setPreviewLoading(false)
    }
  }

  const resetForm = () => {
    setEditingId(null)
    setFormData({
      name: '',
      content_type: 'article',
      prompt_template: '',
      output_format: 'text',
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">内容模板管理</h1>
          <p className="text-gray-600 mt-1">管理内容生成模板</p>
        </div>
        <button
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={20} />
          新增模板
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

      {/* Templates Table */}
      <div className="card">
        {loading ? (
          <div className="p-8 text-center text-gray-500">加载中...</div>
        ) : templates.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-500 text-lg">暂无模板</p>
            <p className="text-gray-400 text-sm mt-2">点击"新增模板"创建第一个模板</p>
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
                    内容类型
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    输出格式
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
                {templates.map((template) => (
                  <tr key={template.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium text-gray-900">
                      {template.name}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {template.content_type}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {template.output_format}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {formatDateTime(template.created_at)}
                    </td>
                    <td className="py-3 px-4 flex items-center gap-2">
                      <button
                        onClick={() => handleEdit(template)}
                        className="p-2 hover:bg-gray-200 rounded transition-colors"
                        title="编辑"
                      >
                        <Edit2 size={18} className="text-primary-600" />
                      </button>
                      <button
                        onClick={() => handleDelete(template.id)}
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
                {editingId ? '编辑模板' : '新增模板'}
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
                  placeholder="例：微博文案生成"
                  className="input-base"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label-base">内容类型</label>
                  <input
                    type="text"
                    value={formData.content_type}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        content_type: e.target.value,
                      })
                    }
                    placeholder="例：article"
                    className="input-base"
                    required
                  />
                </div>
                <div>
                  <label className="label-base">输出格式</label>
                  <input
                    type="text"
                    value={formData.output_format}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        output_format: e.target.value,
                      })
                    }
                    placeholder="例：text, markdown"
                    className="input-base"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="label-base">
                  提示词模板 (支持 {{'{{'}}variable{{'}}'}} 变量)
                </label>
                <textarea
                  value={formData.prompt_template}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      prompt_template: e.target.value,
                    })
                  }
                  placeholder={`请生成一篇关于"{{'{{'}}title{{'}}'}}"的{{'{{'}}type{{'}}'}},内容要点: {{'{{'}}description{{'}}'}}`}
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
                {editingId && (
                  <button
                    type="button"
                    onClick={handlePreview}
                    disabled={previewLoading}
                    className="flex-1 btn-secondary flex items-center justify-center gap-2"
                  >
                    <Eye size={18} />
                    {previewLoading ? '预览中...' : '预览'}
                  </button>
                )}
                <button type="submit" className="flex-1 btn-primary">
                  {editingId ? '更新' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">模板预览</h2>
            </div>

            <div className="p-6">
              <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm max-h-64 overflow-y-auto whitespace-pre-wrap break-words">
                {previewResult}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowPreview(false)}
                className="btn-secondary"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
