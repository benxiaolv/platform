import { useState, useEffect } from 'react'
import { Plus, Trash2, Edit2, X, Wifi, WifiOff } from 'lucide-react'
import * as channelsApi from '../services/channels'

interface Channel {
  id: string
  name: string
  channel_type: string
  credentials: Record<string, any>
  is_active: boolean
  token_expires_at?: string
  created_at: string
}

const channelTypeLabels: Record<string, string> = {
  wechat_mp: '微信公众号',
  wechat_video: '微信视频号',
  douyin: '抖音',
  xiaohongshu: '小红书',
  custom_webhook: '自定义 Webhook',
}

const channelTypeColors: Record<string, string> = {
  wechat_mp: 'bg-green-100 text-green-700',
  wechat_video: 'bg-green-100 text-green-700',
  douyin: 'bg-pink-100 text-pink-700',
  xiaohongshu: 'bg-red-100 text-red-700',
  custom_webhook: 'bg-gray-100 text-gray-700',
}

export default function Channels() {
  const [channels, setChannels] = useState<Channel[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Channel | null>(null)
  const [testing, setTesting] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    channel_type: 'wechat_mp',
    credentials: {} as Record<string, string>,
  })

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const res = await channelsApi.list()
      setChannels(res.data || res)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  function openCreate() {
    setEditing(null)
    setForm({ name: '', channel_type: 'wechat_mp', credentials: {} })
    setShowModal(true)
  }

  function openEdit(ch: Channel) {
    setEditing(ch)
    setForm({
      name: ch.name,
      channel_type: ch.channel_type,
      credentials: { ...ch.credentials },
    })
    setShowModal(true)
  }

  async function handleSave() {
    try {
      if (editing) {
        await channelsApi.update(editing.id, form)
      } else {
        await channelsApi.create(form)
      }
      setShowModal(false)
      load()
    } catch (e) { console.error(e) }
  }

  async function handleDelete(id: string) {
    if (!confirm('确定删除此渠道？')) return
    await channelsApi.remove(id)
    load()
  }

  async function handleTest(id: string) {
    setTesting(id)
    try {
      await channelsApi.test(id)
      alert('连接测试成功！')
    } catch (e: any) {
      alert('测试失败: ' + (e.response?.data?.detail || e.message))
    }
    setTesting(null)
  }

  function credFields(type: string): { key: string; label: string; type?: string }[] {
    switch (type) {
      case 'wechat_mp':
        return [
          { key: 'app_id', label: 'AppID' },
          { key: 'app_secret', label: 'AppSecret', type: 'password' },
        ]
      case 'wechat_video':
        return [
          { key: 'app_id', label: 'AppID' },
          { key: 'app_secret', label: 'AppSecret', type: 'password' },
        ]
      case 'douyin':
        return [
          { key: 'client_key', label: 'Client Key' },
          { key: 'client_secret', label: 'Client Secret', type: 'password' },
        ]
      case 'xiaohongshu':
        return [
          { key: 'app_key', label: 'App Key' },
          { key: 'app_secret', label: 'App Secret', type: 'password' },
        ]
      case 'custom_webhook':
        return [
          { key: 'webhook_url', label: 'Webhook URL' },
          { key: 'secret', label: 'Secret (可选)', type: 'password' },
        ]
      default:
        return []
    }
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
        <h1 className="text-2xl font-bold text-gray-900">发布渠道</h1>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
          <Plus size={18} /> 绑定渠道
        </button>
      </div>

      {channels.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500 text-lg">暂无发布渠道</p>
          <p className="text-gray-400 mt-2">绑定您的公众号、视频号等平台，实现内容自动发布</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {channels.map((ch) => (
            <div key={ch.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">{ch.name}</h3>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${channelTypeColors[ch.channel_type] || 'bg-gray-100 text-gray-700'}`}>
                    {channelTypeLabels[ch.channel_type] || ch.channel_type}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => handleTest(ch.id)} disabled={testing === ch.id} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="测试连接">
                    {testing === ch.id ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600" /> : <Wifi size={16} />}
                  </button>
                  <button onClick={() => openEdit(ch)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDelete(ch.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-500">
                {ch.is_active ? (
                  <><Wifi size={14} className="text-green-500" /> 已连接</>
                ) : (
                  <><WifiOff size={14} className="text-red-500" /> 未连接</>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">{editing ? '编辑渠道' : '绑定渠道'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-gray-100 rounded-lg"><X size={20} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">渠道名称</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="例: 我的公众号"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">渠道类型</label>
                <select
                  value={form.channel_type}
                  onChange={(e) => setForm((f) => ({ ...f, channel_type: e.target.value, credentials: {} }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  {Object.entries(channelTypeLabels).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              {credFields(form.channel_type).map((field) => (
                <div key={field.key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                  <input
                    type={field.type || 'text'}
                    value={form.credentials[field.key] || ''}
                    onChange={(e) => setForm((f) => ({
                      ...f,
                      credentials: { ...f.credentials, [field.key]: e.target.value },
                    }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>
              ))}
            </div>
            <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition">取消</button>
              <button onClick={handleSave} className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">保存</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
