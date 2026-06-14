'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useUIStore } from '@/store/ui-store';
import {
  LayoutDashboard,
  Bell,
  Shield,
  Target,
  AlertTriangle,
  Database,
  FileText,
  BarChart3,
  Users,
  ScrollText,
  ChevronLeft,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

export function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();

  const navItems = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, role: 'viewer' },
    { label: 'Alert Center', href: '/alerts', icon: Bell, role: 'viewer' },
    { label: 'Incidents', href: '/incidents', icon: AlertTriangle, role: 'viewer' },
    { label: 'Threat Detection', href: '/threats', icon: Shield, role: 'viewer' },
    { label: 'MITRE ATT&CK', href: '/mitre', icon: Target, role: 'viewer' },
    { label: 'IOC Repository', href: '/iocs', icon: Database, role: 'viewer' },
    { label: 'Log Explorer', href: '/logs', icon: FileText, role: 'viewer' },
    { label: 'Reports', href: '/reports', icon: BarChart3, role: 'viewer' },
    { label: 'Audit Trail', href: '/audit', icon: ScrollText, role: 'analyst' },
    { label: 'User Management', href: '/users', icon: Users, role: 'admin' },
  ];

  // Check if user has permission to see item
  const hasRolePermission = (itemRole: string) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    if (user.role === 'analyst') return itemRole !== 'admin';
    return itemRole === 'viewer';
  };

  return (
    <aside
      className={`fixed top-0 left-0 z-20 h-screen glass-sidebar flex flex-col text-white transition-all duration-300 ease-in-out ${
        sidebarCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center px-4 border-b border-white/10">
        <Link href="/dashboard" className="flex items-center gap-3 select-none">
          <div className="p-2 bg-gradient-to-tr from-purple-500 to-indigo-600 rounded-lg shadow-lg">
            <ShieldAlert size={20} className="text-white animate-pulse" />
          </div>
          {!sidebarCollapsed && (
            <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-white via-purple-100 to-purple-300 bg-clip-text text-transparent">
              BREACH-R
            </span>
          )}
        </Link>
      </div>

      {/* Navigation Items */}
      <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          if (!hasRolePermission(item.role)) return null;

          const Icon = item.icon;
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group relative ${
                isActive
                  ? 'bg-white/10 text-white shadow-inner border-l-4 border-purple-400'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon
                size={20}
                className={`transition-colors ${
                  isActive ? 'text-purple-400' : 'group-hover:text-purple-300'
                }`}
              />
              {!sidebarCollapsed && (
                <span className="text-sm font-medium">{item.label}</span>
              )}

              {/* Tooltip for collapsed mode */}
              {sidebarCollapsed && (
                <div className="absolute left-full ml-4 px-3 py-1.5 bg-gray-900/90 text-white text-xs font-semibold rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-xl border border-white/10 backdrop-blur-md">
                  {item.label}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Sidebar Collapse Toggle Button */}
      <div className="p-4 border-t border-white/10">
        <button
          onClick={toggleSidebar}
          className="w-full flex items-center justify-center p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
        >
          {sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>
    </aside>
  );
}
