import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, FileKey, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../store';
import { cn } from '../utils';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const login = useAppStore((state) => state.login);
  const currentUser = useAppStore((state) => state.currentUser);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (currentUser) {
      const from = (location.state as { from?: Location })?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    }
  }, [currentUser, navigate, location]);

  const from = (location.state as { from?: Location })?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const result = await login({ username, password });
      if (result.success) {
        setSuccess('登录成功，正在跳转...');
        setTimeout(() => {
          navigate(from, { replace: true });
        }, 500);
      } else {
        setError(result.message || '登录失败');
      }
    } catch (err) {
      setError('登录时发生错误，请重试');
    } finally {
      setLoading(false);
    }
  };

  const demoAccounts = [
    { role: '系统管理员', username: 'admin', desc: '完整系统管理权限' },
    { role: '采购方', username: 'buyer1', desc: '发布招标、查看投标' },
    { role: '供应商', username: 'supplier1', desc: '查看项目、提交投标' },
    { role: '评委', username: 'judge1', desc: '评标打分' },
  ];

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-20 left-20 w-64 h-64 bg-white rounded-full blur-3xl"></div>
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-blue-400 rounded-full blur-3xl"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500 rounded-full blur-3xl opacity-30"></div>
          </div>
          <div className="relative z-10 h-full flex flex-col justify-between p-12">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
                <FileKey className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">招标投标管理系统</h1>
                <p className="text-blue-200">Bidding Management System</p>
              </div>
            </div>
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="text-4xl font-bold text-white leading-tight">
                  全流程电子化<br />招标采购平台
                </h2>
                <p className="text-xl text-blue-200 max-w-md">
                  实现从招标公告发布、投标、评标、定标到合同执行的全过程数字化管理，确保公开、公平、公正。
                </p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-2xl bg-white/10 backdrop-blur-sm p-4">
                  <p className="text-3xl font-bold text-white">100%</p>
                  <p className="text-sm text-blue-200">流程可追溯</p>
                </div>
                <div className="rounded-2xl bg-white/10 backdrop-blur-sm p-4">
                  <p className="text-3xl font-bold text-white">AES</p>
                  <p className="text-sm text-blue-200">加密传输</p>
                </div>
                <div className="rounded-2xl bg-white/10 backdrop-blur-sm p-4">
                  <p className="text-3xl font-bold text-white">3+</p>
                  <p className="text-sm text-blue-200">采购方式</p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-blue-200 text-sm">
              <CheckCircle2 className="h-4 w-4" />
              <span>支持公开招标、邀请招标、单一来源采购</span>
            </div>
          </div>
        </div>
      </div>
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gray-50">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500">
              <FileKey className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">招标投标管理系统</h1>
              <p className="text-sm text-gray-500">Bidding Management System</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">欢迎回来</h2>
              <p className="text-gray-500">请登录您的账户继续</p>
            </div>
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100 flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}
            {success && (
              <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-100 flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                <p className="text-sm text-green-600">{success}</p>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">用户名</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="请输入用户名"
                    className="w-full h-12 pl-12 pr-4 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">密码</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="请输入密码"
                    className="w-full h-12 pl-12 pr-12 rounded-xl border border-gray-200 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-500/10 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-blue-500 focus:ring-blue-500" />
                  <span className="text-sm text-gray-600">记住我</span>
                </label>
                <a href="#" className="text-sm text-blue-600 hover:text-blue-700 font-medium">忘记密码？</a>
              </div>
              <button
                type="submit"
                disabled={loading}
                className={cn(
                  'w-full h-12 rounded-xl font-semibold text-white transition-all duration-200',
                  'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700',
                  'shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40',
                  'active:scale-[0.98]',
                  'disabled:opacity-70 disabled:cursor-not-allowed'
                )}
              >
                {loading ? '登录中...' : '登 录'}
              </button>
            </form>
            <div className="mt-6 pt-6 border-t border-gray-100">
              <p className="text-center text-sm text-gray-600 mb-4">
                还没有账户？{' '}
                <Link to="/register" className="text-blue-600 hover:text-blue-700 font-semibold">
                  立即注册
                </Link>
              </p>
              <div className="mt-6">
                <p className="text-xs text-gray-500 mb-3">演示账户（密码均为 123456）：</p>
                <div className="grid grid-cols-2 gap-2">
                  {demoAccounts.map((account, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setUsername(account.username);
                        setPassword('123456');
                      }}
                      className="text-left p-2 rounded-lg border border-gray-100 hover:border-blue-200 hover:bg-blue-50/50 transition-all text-xs"
                    >
                      <p className="font-medium text-gray-900">{account.role}</p>
                      <p className="text-gray-500">{account.username}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
