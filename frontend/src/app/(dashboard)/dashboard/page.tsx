'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useWebSocket } from '@/hooks/use-websocket';
import { formatDate, severityBg } from '@/lib/utils';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import {
  ShieldAlert,
  Flame,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Radio,
  Server,
  Activity
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const queryClient = useQueryClient();

  // 1. Fetch Stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => apiClient.get<any>('/api/v1/dashboard/stats'),
    refetchInterval: 30000, // backup refetch every 30s
  });

  // 2. Fetch Timeline Data
  const { data: timelineData, isLoading: timelineLoading } = useQuery({
    queryKey: ['dashboard-timeline'],
    queryFn: () => apiClient.get<any[]>('/api/v1/dashboard/timeline'),
    refetchInterval: 30000,
  });

  // 3. Fetch Severity Distribution
  const { data: severityData, isLoading: severityLoading } = useQuery({
    queryKey: ['dashboard-severity'],
    queryFn: () => apiClient.get<any>('/api/v1/dashboard/severity-distribution'),
    refetchInterval: 30000,
  });

  // 4. Fetch Top Attackers
  const { data: topAttackers, isLoading: attackersLoading } = useQuery({
    queryKey: ['dashboard-attackers'],
    queryFn: () => apiClient.get<any[]>('/api/v1/dashboard/top-sources'),
    refetchInterval: 30000,
  });

  // 5. Fetch Recent Alerts
  const { data: recentAlerts, isLoading: alertsLoading } = useQuery({
    queryKey: ['recent-alerts'],
    queryFn: () => apiClient.get<any>('/api/v1/alerts/', { size: 10 }),
    refetchInterval: 30000,
  });

  // WebSocket for Real-time Auto-Updates
  const { isConnected } = useWebSocket({
    onMessage: (message) => {
      // Invalidate queries when new alert or incident is received
      if (
        message.type === 'alert_new' ||
        (message as any).event === 'alert_new' ||
        message.type === 'alert_update' ||
        (message as any).event === 'alert_update' ||
        (message as any).event === 'incident_new' ||
        (message as any).event === 'incident_update'
      ) {
        queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-timeline'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-severity'] });
        queryClient.invalidateQueries({ queryKey: ['recent-alerts'] });
        queryClient.invalidateQueries({ queryKey: ['dashboard-attackers'] });
      }
    },
  });

  // Pie chart formatting
  const pieData = severityData
    ? [
        { name: 'Critical', value: severityData.critical, color: '#DC2626' },
        { name: 'High', value: severityData.high, color: '#F59E0B' },
        { name: 'Medium', value: severityData.medium, color: '#3B82F6' },
        { name: 'Low', value: severityData.low, color: '#10B981' },
      ].filter((x) => x.value > 0)
    : [];

  const defaultPieData = [
    { name: 'Critical', value: 2, color: '#DC2626' },
    { name: 'High', value: 5, color: '#F59E0B' },
    { name: 'Medium', value: 8, color: '#3B82F6' },
    { name: 'Low', value: 12, color: '#10B981' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Upper header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-purple-950 flex items-center gap-2">
            Security Operations Center (SOC)
          </h1>
          <p className="text-xs font-semibold text-gray-500">
            Real-time security analytics and event intelligence dashboard.
          </p>
        </div>
        {/* WS Status connection */}
        <div className="flex items-center gap-2 bg-white/60 border border-purple-500/10 px-3 py-1.5 rounded-xl shadow-sm self-start md:self-auto select-none">
          <Radio
            size={14}
            className={`${isConnected ? 'text-emerald-500 animate-pulse' : 'text-red-500'}`}
          />
          <span className="text-[10px] font-bold text-gray-600 tracking-wider uppercase">
            {isConnected ? 'Live Engine Connected' : 'Engine Disconnected'}
          </span>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Events */}
        <div className="glass-card p-5 relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                Total Events
              </span>
              <h2 className="text-3xl font-black font-mono text-purple-950 leading-tight">
                {statsLoading ? '...' : stats?.total_events.toLocaleString()}
              </h2>
            </div>
            <div className="p-3 bg-purple-500/10 text-purple-700 rounded-xl">
              <Activity size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs">
            <span className="flex items-center text-emerald-600 font-bold">
              <ArrowUpRight size={14} />
              {stats?.events_trend}%
            </span>
            <span className="text-gray-400 font-semibold">vs past hour</span>
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="glass-card p-5 relative overflow-hidden border-l-4 border-l-red-500">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                Critical Alerts
              </span>
              <h2 className="text-3xl font-black font-mono text-red-600 leading-tight animate-pulse">
                {statsLoading ? '...' : stats?.critical_alerts}
              </h2>
            </div>
            <div className="p-3 bg-red-500/10 text-red-600 rounded-xl">
              <Flame size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs">
            <span className="flex items-center text-emerald-600 font-bold">
              <ArrowUpRight size={14} />
              {stats?.critical_trend}%
            </span>
            <span className="text-gray-400 font-semibold">vs past hour</span>
          </div>
        </div>

        {/* Threats Blocked */}
        <div className="glass-card p-5 relative overflow-hidden border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                Threats Blocked
              </span>
              <h2 className="text-3xl font-black font-mono text-emerald-600 leading-tight">
                {statsLoading ? '...' : stats?.threats_blocked}
              </h2>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-600 rounded-xl">
              <ShieldCheck size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs">
            <span className="flex items-center text-emerald-600 font-bold">
              <ArrowUpRight size={14} />
              {stats?.threats_trend}%
            </span>
            <span className="text-gray-400 font-semibold">vs past hour</span>
          </div>
        </div>

        {/* Active Incidents */}
        <div className="glass-card p-5 relative overflow-hidden border-l-4 border-l-amber-500">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <span className="text-[11px] font-bold tracking-wider text-gray-400 uppercase">
                Active Incidents
              </span>
              <h2 className="text-3xl font-black font-mono text-amber-600 leading-tight">
                {statsLoading ? '...' : stats?.active_incidents}
              </h2>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-600 rounded-xl">
              <AlertTriangle size={20} />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-1.5 text-xs">
            <span className="flex items-center text-red-600 font-bold">
              <ArrowDownRight size={14} />
              {stats?.incidents_trend}%
            </span>
            <span className="text-gray-400 font-semibold">vs past hour</span>
          </div>
        </div>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline Area Chart */}
        <div className="glass-card p-5 lg:col-span-2 flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <div className="space-y-0.5">
              <h3 className="font-bold text-sm text-purple-950">Security Alert Timeline</h3>
              <p className="text-[10px] text-gray-400 font-semibold">
                Alert spikes over the last 24 hours.
              </p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={
                  timelineData && timelineData.length > 0
                    ? timelineData
                    : [
                        { time: '00:00', alerts: 4, critical: 0 },
                        { time: '04:00', alerts: 8, critical: 1 },
                        { time: '08:00', alerts: 15, critical: 2 },
                        { time: '12:00', alerts: 30, critical: 5 },
                        { time: '16:00', alerts: 12, critical: 1 },
                        { time: '20:00', alerts: 6, critical: 0 },
                      ]
                }
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorAlerts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="colorCritical" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#DC2626" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#DC2626" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                <XAxis
                  dataKey="time"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 'bold' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 'bold' }}
                />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid rgba(76, 29, 149, 0.1)',
                    borderRadius: '12px',
                    boxShadow: '0 8px 30px rgba(0,0,0,0.06)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="alerts"
                  stroke="#A855F7"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorAlerts)"
                  name="Alerts"
                />
                <Area
                  type="monotone"
                  dataKey="critical"
                  stroke="#DC2626"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorCritical)"
                  name="Critical Alerts"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Severity Distribution Donut Chart */}
        <div className="glass-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-purple-950 mb-0.5">Severity Distribution</h3>
            <p className="text-[10px] text-gray-400 font-semibold mb-6">
              Distribution of incoming alert severities.
            </p>
          </div>
          <div className="h-52 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData.length > 0 ? pieData : defaultPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(pieData.length > 0 ? pieData : defaultPieData).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none">
                Total Alerts
              </span>
              <span className="text-2xl font-black text-purple-950 font-mono mt-1 leading-none">
                {recentAlerts?.total || 31}
              </span>
            </div>
          </div>
          {/* Custom legend */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            {(pieData.length > 0 ? pieData : defaultPieData).map((d) => (
              <div key={d.name} className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                <span className="text-[10px] font-bold text-gray-600">
                  {d.name}: <span className="font-mono text-gray-900">{d.value}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Recent Alerts & Top Attacker IPs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Alerts List */}
        <div className="glass-card p-5 lg:col-span-2 flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <div className="space-y-0.5">
              <h3 className="font-bold text-sm text-purple-950">Recent Security Alerts</h3>
              <p className="text-[10px] text-gray-400 font-semibold">
                Latest active indicators triggered by rules.
              </p>
            </div>
            <Link
              href="/alerts"
              className="text-[10px] font-bold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg border border-purple-100 transition-colors uppercase tracking-wider"
            >
              Alert Center
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  <th className="py-2.5">Severity</th>
                  <th className="py-2.5">Alert Details</th>
                  <th className="py-2.5">Agent / Host</th>
                  <th className="py-2.5">Attacker IP</th>
                  <th className="py-2.5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {alertsLoading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      Loading recent alerts...
                    </td>
                  </tr>
                ) : !recentAlerts?.items || recentAlerts.items.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">
                      No security alerts recorded.
                    </td>
                  </tr>
                ) : (
                  recentAlerts.items.slice(0, 5).map((alert: any) => (
                    <tr key={alert.id} className="hover:bg-purple-500/5 transition-colors">
                      <td className="py-3.5">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${severityBg(alert.severity)}`}>
                          {alert.severity.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 pr-4">
                        <div className="font-bold text-gray-800 line-clamp-1">{alert.title}</div>
                        <div className="text-[10px] text-gray-400 line-clamp-1">Rule: {alert.rule_id || 'System Ingest'}</div>
                      </td>
                      <td className="py-3.5 text-gray-600 font-semibold flex items-center gap-1.5">
                        <Server size={12} className="text-gray-400" />
                        {alert.agent_name || 'Generic Host'}
                      </td>
                      <td className="py-3.5 font-mono text-gray-600 font-bold">
                        {alert.source_ip || 'N/A'}
                      </td>
                      <td className="py-3.5 text-right text-gray-400 font-mono">
                        {formatDate(alert.received_at).split(',')[1]?.trim() || alert.received_at.substring(11, 19)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Attacker IPs (Threat Score Cards) */}
        <div className="glass-card p-5 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-purple-950 mb-0.5">Top Attacker Sources</h3>
            <p className="text-[10px] text-gray-400 font-semibold mb-6">
              Highest risk remote IP addresses ranked by threat level.
            </p>
          </div>

          <div className="flex-1 flex flex-col gap-4">
            {attackersLoading ? (
              <div className="py-12 text-center text-xs text-gray-400">Loading attackers list...</div>
            ) : !topAttackers || topAttackers.length === 0 ? (
              <div className="py-12 text-center text-xs text-gray-400">No attacker IPs identified.</div>
            ) : (
              topAttackers.map((att) => (
                <div key={att.ip} className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono font-bold text-gray-700">{att.ip}</span>
                    <span className="font-bold text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded text-[10px]">
                      Score: {att.threat_score} / 100
                    </span>
                  </div>
                  {/* Progress bar */}
                  <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-indigo-600 h-full rounded-full transition-all duration-1000"
                      style={{ width: `${att.threat_score}%` }}
                    />
                  </div>
                  <div className="flex justify-between items-center text-[10px] text-gray-400 font-semibold">
                    <span>Active events: {att.count}</span>
                    <span>Threat Profile: High Risk</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
