import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Send,
  Award,
  FileCheck,
  Clock,
  TrendingUp,
  Users,
  DollarSign,
  ArrowRight,
  Calendar,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { useAppStore } from '../store';
import { cn, formatCurrency, formatDate, getStatusColor, getStatusText, calculateCountdown } from '../utils';

export default function Dashboard() {
  const currentUser = useAppStore((state) => state.currentUser);
  const getProjects = useAppStore((state) => state.getProjects);
  const getBids = useAppStore((state) => state.getBids);
  const getContracts = useAppStore((state) => state.getContracts);
  const getNotifications = useAppStore((state) => state.getNotifications);

  const projects = getProjects();
  const bids = currentUser?.role === 'supplier' ? getBids({ supplierId: currentUser.id }) : getBids();
  const contracts = getContracts();
  const notifications = currentUser ? getNotifications(currentUser.id).slice(0, 5) : [];

  const stats = useMemo(() => {
    const baseStats = {
      total: projects.length,
      inProgress: projects.filter((p) => ['published', 'bidding', 'evaluating'].includes(p.status)).length,
      completed: projects.filter((p) => ['completed'].includes(p.status)).length,
      pending: projects.filter((p) => ['draft', 'result', 'contract'].includes(p.status)).length,
    };

    if (currentUser?.role === 'supplier') {
      return {
        ...baseStats,
        myBids: bids.length,
        winningBids: bids.filter((b) => b.rank === 1).length,
        activeContracts: contracts.filter((c) => c.supplierId === currentUser.id && c.status === 'executing').length,
      };
    }

    if (currentUser?.role === 'buyer') {
      return {
        ...baseStats,
        myProjects: projects.filter((p) => p.createdBy === currentUser.id).length,
        totalBudget: projects.filter((p) => p.createdBy === currentUser.id).reduce((sum, p) => sum + p.budget, 0),
        pendingEvaluation: projects.filter((p) => p.status === 'evaluating').length,
      };
    }

    if (currentUser?.role === 'judge') {
      return {
        ...baseStats,
        pendingEvaluation: projects.filter((p) => p.status === 'evaluating').length,
        completedEvaluation: projects.filter((p) => p.status === 'result').length,
      };
    }

    return {
      ...baseStats,
      totalUsers: 0,
      totalBudget: projects.reduce((sum, p) => sum + p.budget, 0),
      pendingApprovals: 0,
    };
  }, [projects, bids, contracts, currentUser]);

  const chartData = [
    { name: '1月', 公开招标: 4, 邀请招标: 2, 单一来源: 1 },
    { name: '2月', 公开招标: 3, 邀请招标: 3, 单一来源: 0 },
    { name: '3月', 公开招标: 5, 邀请招标: 1, 单一来源: 2 },
    { name: '4月', 公开招标: 2, 邀请招标: 4, 单一来源: 1 },
    { name: '5月', 公开招标: 6, 邀请招标: 2, 单一来源: 1 },
    { name: '6月', 公开招标: 4, 邀请招标: 3, 单一来源: 0 },
  ];

  const pieData = [
    { name: '公开招标', value: projects.filter((p) => p.type === 'public').length, color: '#3B82F6' },
    { name: '邀请招标', value: projects.filter((p) => p.type === 'invited').length, color: '#8B5CF6' },
    { name: '单一来源', value: projects.filter((p) => p.type === 'single_source').length, color: '#F59E0B' },
  ];

  const recentProjects = projects.slice(0, 5);
  const urgentProjects = projects.filter((p) => p.status === 'bidding' && new Date(p.bidDeadline) > new Date()).slice(0, 3);

  const StatCard = ({ icon: Icon, label, value, subValue, color, to }: any) => (
    <Link
      to={to || '#'}
      className={cn(
        'group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm transition-all duration-300',
        'hover:shadow-lg hover:-translate-y-1',
        'border border-gray-100'
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{label}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
          {subValue && <p className="mt-1 text-sm text-gray-400">{subValue}</p>}
        </div>
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-xl', color)}>
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
      <div className="mt-4 flex items-center text-sm text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
        查看详情 <ArrowRight className="ml-1 h-4 w-4" />
      </div>
    </Link>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          欢迎回来，{currentUser?.name}
        </h1>
        <p className="mt-1 text-gray-500">
          {formatDate(new Date(), 'YYYY年MM月DD日')} · {getStatusText(currentUser?.role || '')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={FileText}
          label="项目总数"
          value={stats.total}
          subValue={`进行中 ${stats.inProgress} 个`}
          color="bg-blue-500"
          to="/projects"
        />
        <StatCard
          icon={Send}
          label="投标总数"
          value={bids.length}
          subValue={`本月新增 ${Math.floor(bids.length * 0.3)} 个`}
          color="bg-green-500"
          to="/bids"
        />
        <StatCard
          icon={Award}
          label="已完成项目"
          value={stats.completed}
          subValue={`占比 ${Math.round((stats.completed / (stats.total || 1)) * 100)}%`}
          color="bg-amber-500"
          to="/results"
        />
        <StatCard
          icon={FileCheck}
          label="执行中合同"
          value={contracts.filter((c) => c.status === 'executing').length}
          subValue={`总金额 ${formatCurrency(contracts.filter((c) => c.status === 'executing').reduce((sum, c) => sum + c.amount, 0))}`}
          color="bg-purple-500"
          to="/contracts"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">招标趋势</h2>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Calendar className="h-4 w-4" />
              近6个月
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9CA3AF" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Bar dataKey="公开招标" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="邀请招标" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="单一来源" fill="#F59E0B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">采购方式分布</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={70}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend
                  verticalAlign="bottom"
                  iconType="circle"
                  formatter={(value) => <span className="text-sm text-gray-600">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">最新项目</h2>
            <Link to="/projects" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              查看全部 <ArrowRight className="inline h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {recentProjects.map((project) => (
              <div
                key={project.id}
                className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                  <FileText className="h-6 w-6 text-blue-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900 truncate">{project.title}</p>
                    <span className={cn('px-2 py-0.5 rounded-full text-xs font-medium', getStatusColor(project.status))}>
                      {getStatusText(project.status)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {getStatusText(project.type)} · 预算 {formatCurrency(project.budget)}
                  </p>
                </div>
                {project.status === 'bidding' && (
                  <div className="text-right">
                    <p className="text-xs text-gray-400">截止倒计时</p>
                    <p className="text-sm font-medium text-orange-600">{calculateCountdown(project.bidDeadline)}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">待办事项</h2>
              <AlertCircle className="h-5 w-5 text-orange-500" />
            </div>
            <div className="space-y-3">
              {urgentProjects.map((project) => (
                <div key={project.id} className="flex items-start gap-3 p-3 rounded-xl bg-orange-50">
                  <Clock className="h-5 w-5 text-orange-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{project.title}</p>
                    <p className="text-xs text-orange-600 mt-0.5">
                      投标截止还剩 {calculateCountdown(project.bidDeadline)}
                    </p>
                  </div>
                </div>
              ))}
              {urgentProjects.length === 0 && (
                <div className="text-center py-6">
                  <CheckCircle2 className="h-8 w-8 text-green-500 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">暂无待办事项</p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">最新通知</h2>
              <span className="text-xs text-gray-400">{notifications.filter((n) => !n.read).length} 条未读</span>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={cn(
                    'p-3 rounded-xl transition-colors',
                    !notification.read ? 'bg-blue-50' : 'hover:bg-gray-50'
                  )}
                >
                  <p className="text-sm font-medium text-gray-900">{notification.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{notification.content}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDate(notification.createdAt, 'MM-DD HH:mm')}</p>
                </div>
              ))}
              {notifications.length === 0 && (
                <div className="text-center py-6">
                  <p className="text-sm text-gray-500">暂无通知</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
