import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, AlertCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { datasourcesService } from '../services/datasources'
import { agentsService } from '../services/agents'
import { pipelinesService } from '../services/pipelines'
import { tasksService, TaskExecution } from '../services/tasks'
import { formatDateTime, formatRelativeTime } from '../utils/formatDate'

export const Dashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState({
    datasourceCount: 0,
    agentCount: 0,
    pipelineCount: 0,
    taskExecutionCount: 0,
  })
  const [recentExecutions, setRecentExecutions] = useState<TaskExecution[]>([])

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true)
        const [datasources, agents, pipelines, tasks] = await Promise.all([
          datasourcesService.listDatasources(),
          agentsService.listAgents(),
          pipelinesService.listPipelines(),
          tasksService.listTasks(),
        ])

        setStats({
          datasourceCount: datasources.length,
          agentCount: agents.length,
          pipelineCount: pipelines.length,
          taskExecutionCount: tasks.length,
        })

        // Load recent executions from first 5 tasks
        const executions: TaskExecution[] = []
        for (const task of tasks.slice(0, 5)) {
          try {
            const taskExecutions = await tasksService.listExecutions(task.id)
            executions.push(...taskExecutions.slice(0, 2))
          } catch {
            // Ignore errors for individual task executions
          }
        }
        setRecentExecutions(executions.slice(0, 10))
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error ? err.message : '加载数据失败'
        setError(errorMsg)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [])

  const StatCard = ({
    title,
    value,
    onClick,
  }: {
    title: string
    value: number
    onClick: () => void
  }) => (
    <button
      onClick={onClick}
      className="card p-6 hover:shadow-md transition-shadow text-left"
    >
      <p className="text-gray-600 text-sm font-medium">{title}</p>
      <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
    </button>
  )

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="card bg-gradient-to-r from-primary-600 to-primary-700 p-8 text-white">
        <h1 className="text-3xl font-bold">欢迎回来，{user?.nickname}</h1>
        <p className="text-primary-100 mt-2">
          {user?.company_name
            ? `${user.company_name} - 企业内容矩阵自动化`
            : '企业内容矩阵自动化平台'}
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="card bg-red-50 border-red-200 p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium text-red-900">加载失败</h3>
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      {!loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="数据源数量"
            value={stats.datasourceCount}
            onClick={() => navigate('/datasources')}
          />
          <StatCard
            title="Agent 数量"
            value={stats.agentCount}
            onClick={() => navigate('/agents')}
          />
          <StatCard
            title="生产管线数量"
            value={stats.pipelineCount}
            onClick={() => navigate('/pipelines')}
          />
          <StatCard
            title="定时任务数量"
            value={stats.taskExecutionCount}
            onClick={() => navigate('/tasks')}
          />
        </div>
      )}

      {/* Recent Executions */}
      <div className="card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Activity className="w-5 h-5 text-primary-600" />
          <h2 className="text-lg font-bold text-gray-900">最近任务执行</h2>
        </div>

        {loading ? (
          <div className="text-center py-8 text-gray-500">
            加载中...
          </div>
        ) : recentExecutions.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500">暂无任务执行记录</p>
            <button
              onClick={() => navigate('/tasks')}
              className="mt-4 text-primary-600 hover:text-primary-700 font-medium"
            >
              创建第一个定时任务 →
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    任务 ID
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    状态
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    开始时间
                  </th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">
                    执行时长
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentExecutions.map((execution) => (
                  <tr key={execution.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-gray-900">
                      {execution.task_id.slice(0, 8)}...
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                          execution.status === 'success'
                            ? 'bg-green-100 text-green-700'
                            : execution.status === 'error'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                        }`}
                      >
                        {execution.status === 'success'
                          ? '成功'
                          : execution.status === 'error'
                          ? '失败'
                          : '运行中'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {formatRelativeTime(execution.started_at)}
                    </td>
                    <td className="py-3 px-4 text-gray-600">
                      {execution.finished_at
                        ? `${Math.round((new Date(execution.finished_at).getTime() - new Date(execution.started_at).getTime()) / 1000)}s`
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => navigate('/datasources')}
          className="card p-6 hover:shadow-md transition-shadow text-center"
        >
          <p className="text-2xl mb-2">📊</p>
          <p className="font-medium text-gray-900">配置数据源</p>
          <p className="text-xs text-gray-600 mt-1">RSS、API 或手动输入</p>
        </button>

        <button
          onClick={() => navigate('/pipelines')}
          className="card p-6 hover:shadow-md transition-shadow text-center"
        >
          <p className="text-2xl mb-2">⚡</p>
          <p className="font-medium text-gray-900">创建管线</p>
          <p className="text-xs text-gray-600 mt-1">自动化内容生产流程</p>
        </button>

        <button
          onClick={() => navigate('/channels')}
          className="card p-6 hover:shadow-md transition-shadow text-center"
        >
          <p className="text-2xl mb-2">📡</p>
          <p className="font-medium text-gray-900">配置发布渠道</p>
          <p className="text-xs text-gray-600 mt-1">多平台一键发布</p>
        </button>
      </div>
    </div>
  )
}
