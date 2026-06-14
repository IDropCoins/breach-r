'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth-store';
import { useUIStore } from '@/store/ui-store';
import { useWebSocket } from '@/hooks/use-websocket';
import { Bell, LogOut, User as UserIcon, Shield, Search, X } from 'lucide-react';

export function Topbar() {
  const { user, logout } = useAuthStore();
  const { notifications, addNotification, removeNotification } = useUIStore();
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsDropdownOpen, setNotificationsDropdownOpen] = useState(false);
  const [timeStr, setTimeStr] = useState('');

  // Clock ticks every second
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Global WebSocket listener for real-time security events
  useWebSocket({
    onMessage: (message) => {
      if (message.type === 'alert_new' || (message as any).event === 'alert_new') {
        const alertData = message.data || (message as any).data;
        addNotification({
          type: alertData.severity === 'critical' ? 'error' : 'warning',
          title: `ALERT: ${alertData.title}`,
          message: `${alertData.agent_name} - Severity: ${alertData.severity.toUpperCase()}`,
        });
      } else if ((message as any).event === 'incident_new') {
        const incidentData = (message as any).data;
        addNotification({
          type: 'info',
          title: `INCIDENT CREATED: ${incidentData.incident_number}`,
          message: incidentData.title,
        });
      }
    },
  });

  return (
    <header className="h-16 border-b border-black/5 bg-white/40 backdrop-blur-md flex items-center justify-between px-6 z-10">
      {/* Left Search Bar */}
      <div className="relative w-72">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder="Search endpoints, rules, alerts..."
          className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white/60 border border-purple-500/10 focus:outline-none focus:border-purple-500/30 transition-all font-medium text-gray-700"
        />
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Real-time Clock */}
        <div className="hidden md:block text-xs font-mono bg-purple-500/5 text-purple-900 px-3 py-1.5 rounded-lg border border-purple-500/10 shadow-inner select-none font-bold">
          {timeStr}
        </div>

        {/* Notifications Tray */}
        <div className="relative">
          <button
            onClick={() => {
              setNotificationsDropdownOpen(!notificationsDropdownOpen);
              setProfileDropdownOpen(false);
            }}
            className="p-2.5 rounded-xl hover:bg-black/5 text-gray-600 transition-colors relative cursor-pointer"
          >
            <Bell size={18} />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-white animate-bounce">
                {notifications.length}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {notificationsDropdownOpen && (
            <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto glass-card rounded-2xl p-2 z-50 flex flex-col gap-1 border border-purple-500/10 animate-fade-in shadow-2xl">
              <div className="flex items-center justify-between p-2 border-b border-gray-100">
                <span className="font-bold text-xs text-purple-900">Live Notifications</span>
                <span className="text-[10px] text-gray-400 font-mono">Real-time Feed</span>
              </div>
              <div className="flex flex-col gap-1 mt-1">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-400">
                    No active notifications.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-xl border flex flex-col gap-0.5 relative group ${
                        n.type === 'error'
                          ? 'bg-red-50/50 border-red-100/60'
                          : n.type === 'warning'
                          ? 'bg-amber-50/50 border-amber-100/60'
                          : 'bg-blue-50/50 border-blue-100/60'
                      }`}
                    >
                      <button
                        onClick={() => removeNotification(n.id)}
                        className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={12} />
                      </button>
                      <span className="text-[11px] font-bold text-gray-800">{n.title}</span>
                      <span className="text-[10px] text-gray-500">{n.message}</span>
                      <span className="text-[8px] text-gray-400 font-mono mt-1 align-self-end">
                        {new Date(n.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Account Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setProfileDropdownOpen(!profileDropdownOpen);
              setNotificationsDropdownOpen(false);
            }}
            className="flex items-center gap-3 p-1.5 pr-3.5 rounded-xl hover:bg-black/5 text-gray-700 transition-all select-none cursor-pointer"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-lg">
              {user?.full_name?.substring(0, 2).toUpperCase() || 'SO'}
            </div>
            <div className="hidden md:flex flex-col text-left">
              <span className="text-xs font-bold text-gray-800 leading-tight">
                {user?.full_name || 'Loading analyst...'}
              </span>
              <span className="text-[9px] font-bold tracking-wider text-purple-600 uppercase">
                {user?.role || 'analyst'}
              </span>
            </div>
          </button>

          {/* Profile Dropdown */}
          {profileDropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 glass-card rounded-2xl p-1.5 z-50 flex flex-col border border-purple-500/10 animate-fade-in shadow-2xl">
              <div className="p-2 border-b border-gray-100 text-xs font-medium text-gray-500">
                Connected as <span className="font-bold text-gray-700">{user?.email}</span>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-2.5 px-3 py-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 rounded-xl transition-all cursor-pointer font-bold mt-1 text-left"
              >
                <LogOut size={14} />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
