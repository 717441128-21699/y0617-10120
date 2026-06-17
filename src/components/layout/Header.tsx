import { useState, useEffect, useRef } from 'react';
import { Bell, Search, ChevronDown, Clock } from 'lucide-react';
import { useAppStore } from '../../store';
import { cn, formatDate, getStatusText } from '../../utils';
import type { Notification } from '../../../shared/types';

export function Header() {
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const currentUser = useAppStore((state) => state.currentUser);
  const getNotifications = useAppStore((state) => state.getNotifications);
  const markNotificationRead = useAppStore((state) => state.markNotificationRead);
  const getUnreadCount = useAppStore((state) => state.getUnreadCount);

  const notifications: Notification[] = currentUser ? getNotifications(currentUser.id) : [];
  const unreadCount = currentUser ? getUnreadCount(currentUser.id) : 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (id: number) => {
    markNotificationRead(id);
  };

  const getNotificationIcon = (type: string) => {
    const iconClass = {
      success: 'bg-green-100 text-green-600',
      warning: 'bg-yellow-100 text-yellow-600',
      error: 'bg-red-100 text-red-600',
      info: 'bg-blue-100 text-blue-600',
    };
    return iconClass[type as keyof typeof iconClass] || iconClass.info;
  };

  return (
    <header className="flex h-16 items-center justify-between border-b border-gray-200 bg-white px-6">
      <div className="flex items-center gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="搜索项目、供应商..."
            className="h-9 w-64 rounded-lg border border-gray-200 bg-gray-50 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 rounded-lg bg-blue-50 px-3 py-1.5">
          <Clock className="h-4 w-4 text-blue-600" />
          <span className="text-sm text-blue-600">{formatDate(new Date(), 'YYYY年MM月DD日')}</span>
        </div>

        <div className="relative" ref={notificationRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition-all hover:bg-gray-50 hover:text-gray-900"
          >
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl">
              <div className="border-b border-gray-100 px-4 py-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">通知中心</h3>
                  <span className="text-xs text-gray-500">{unreadCount} 条未读</span>
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-gray-500">
                    暂无通知
                  </div>
                ) : (
                    notifications.slice(0, 10).map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => handleNotificationClick(notification.id)}
                      className={cn(
                        'cursor-pointer border-b border-gray-50 px-4 py-3 transition-colors hover:bg-gray-50',
                        !notification.read && 'bg-blue-50/50'
                      )}
                    >
                      <div className="flex gap-3">
                        <div className={cn('flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full', getNotificationIcon(notification.type))}>
                          <Bell className="h-4 w-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-sm font-medium', !notification.read ? 'text-gray-900' : 'text-gray-600')}>
                            {notification.title}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-500 line-clamp-2">
                            {notification.content}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            {formatDate(notification.createdAt, 'MM-DD HH:mm')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-sm font-medium text-gray-900">{currentUser?.name}</p>
            <p className="text-xs text-gray-500">{getStatusText(currentUser?.role || '')}</p>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-blue-600 font-bold text-white">
            {currentUser?.name.charAt(0)}
          </div>
        </div>
      </div>
    </header>
  );
}
