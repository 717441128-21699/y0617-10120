import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Send,
  Award,
  FileCheck,
  ScrollText,
  Settings,
  Users,
  LogOut,
  Bell,
  ClipboardList,
  FileKey,
} from 'lucide-react';
import { useAppStore } from '../../store';
import { cn, getRoleText } from '../../utils';

const menuConfig = {
  admin: [
    { path: '/dashboard', icon: LayoutDashboard, label: '首页仪表盘' },
    { path: '/projects', icon: FileText, label: '招标项目' },
    { path: '/bids', icon: Send, label: '投标管理' },
    { path: '/evaluation', icon: ClipboardList, label: '评标管理' },
    { path: '/results', icon: Award, label: '结果公示' },
    { path: '/contracts', icon: FileCheck, label: '合同管理' },
    { path: '/audit-log', icon: ScrollText, label: '审计日志' },
    { path: '/users', icon: Users, label: '用户管理' },
    { path: '/process-config', icon: Settings, label: '流程配置' },
  ],
  buyer: [
    { path: '/dashboard', icon: LayoutDashboard, label: '首页仪表盘' },
    { path: '/projects', icon: FileText, label: '招标项目' },
    { path: '/bids', icon: Send, label: '投标查看' },
    { path: '/evaluation', icon: ClipboardList, label: '评标管理' },
    { path: '/results', icon: Award, label: '结果公示' },
    { path: '/contracts', icon: FileCheck, label: '合同管理' },
  ],
  supplier: [
    { path: '/dashboard', icon: LayoutDashboard, label: '首页仪表盘' },
    { path: '/projects', icon: FileText, label: '招标项目' },
    { path: '/bids', icon: Send, label: '我的投标' },
    { path: '/results', icon: Award, label: '结果公示' },
    { path: '/contracts', icon: FileCheck, label: '我的合同' },
  ],
  judge: [
    { path: '/dashboard', icon: LayoutDashboard, label: '首页仪表盘' },
    { path: '/projects', icon: FileText, label: '招标项目' },
    { path: '/evaluation', icon: ClipboardList, label: '待评标项目' },
    { path: '/results', icon: Award, label: '结果公示' },
  ],
};

export function Sidebar() {
  const currentUser = useAppStore((state) => state.currentUser);
  const logout = useAppStore((state) => state.logout);
  const getUnreadCount = useAppStore((state) => state.getUnreadCount);
  const navigate = useNavigate();

  const menuItems = currentUser ? menuConfig[currentUser.role] || [] : [];
  const unreadCount = currentUser ? getUnreadCount(currentUser.id) : 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen w-64 flex-col bg-gradient-to-b from-slate-900 to-slate-800 text-white">
      <div className="flex h-16 items-center border-b border-slate-700 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500">
            <FileKey className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold">招标投标系统</h1>
            <p className="text-xs text-slate-400">电子招投标平台</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200',
                  isActive
                    ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/30'
                    : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                )
              }
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.path === '/bids' && unreadCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-xs font-bold">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-slate-700 p-4">
        <div className="mb-4 rounded-lg bg-slate-800/50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600 font-bold">
              {currentUser?.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-medium">{currentUser?.name}</p>
              <p className="truncate text-xs text-slate-400">
                {currentUser?.company || getRoleText(currentUser?.role || '')}
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-700/50 hover:text-white"
        >
          <LogOut className="h-5 w-5" />
          <span>退出登录</span>
        </button>
      </div>
    </div>
  );
}
