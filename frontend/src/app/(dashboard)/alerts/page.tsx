'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useWebSocket } from '@/hooks/use-websocket';
import { formatDate, severityBg } from '@/lib/utils';
import {
  Search,
  Filter,
  CheckCircle,
  Eye,
  Server,
  ArrowRightLeft,
  X,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  ShieldAlert
} from 'lucide-react';

export default function AlertsPage() {
  const queryClient = useQueryClient();

  // Filters
  const [severity, setSeverity] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);
  const [detailAlertId, setDetailAlertId] = useState<string | null>(null);

  // 1. Query Alerts
  const { data, isLoading } = useQuery({
    queryKey: ['alerts', severity, statusFilter, search, page],
    queryFn: () =>
      apiClient.get<any>('/api/v1/alerts/', {
        severity: severity || undefined,
        status: statusFilter || undefined,
        search: search || undefined,
        page,
        size: 20,
      }),
  });

  // 2. Query Detail Alert
  const { data: detailAlert } = useQuery({
    queryKey: ['alert-detail', detailAlertId],
    queryFn: () => apiClient.get<any>(`/api/v1/alerts/${detailAlertId}`),
    enabled: !!detailAlertId,
  });

  // WebSocket Auto-Refresh
  useWebSocket({
    onMessage: (message) => {
      if (
        message.type === 'alert_new' ||
        (message as any).event === 'alert_new' ||
        message.type === 'alert_update' ||
        (message as any).event === 'alert_update'
      ) {
        queryClient.invalidateQueries({ queryKey: ['alerts'] });
        if (detailAlertId) {
          queryClient.invalidateQueries({ queryKey: ['alert-detail', detailAlertId] });
        }
      }
    },
  });

  // Mutations
  const updateAlertMutation = useMutation({
    mutationFn: ({ id, status, assigned_to }: { id: string; status?: string; assigned_to?: string }) =>
      apiClient.patch(`/api/v1/alerts/${id}`, { status, assigned_to }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      if (detailAlertId) {
        queryClient.invalidateQueries({ queryKey: ['alert-detail', detailAlertId] });
      }
    },
  });

  const escalateMutation = useMutation({
    mutationFn: (id: string) => apiClient.post(`/api/v1/alerts/${id}/escalate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      alert('Alert successfully escalated to an active incident.');
    },
  });

  const bulkMutation = useMutation({
    mutationFn: ({ ids, action }: { ids: string[]; action: string }) =>
      apiClient.post('/api/v1/alerts/bulk-action', { alert_ids: ids, action }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
      setSelectedAlerts([]);
      alert('Bulk action applied successfully.');
    },
  });

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked && data?.items) {
      setSelectedAlerts(data.items.map((x: any) => x.id));
    } else {
      setSelectedAlerts([]);
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedAlerts((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const applyBulkAction = (action: string) => {
    if (selectedAlerts.length === 0) return;
    bulkMutation.mutate({ ids: selectedAlerts, action });
  };

  return (
    <div className="space-y-6 relative min-h-[calc(100vh-8rem)]">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-purple-950">Alert Center</h1>
        <p className="text-xs font-semibold text-gray-500">
          Monitor, investigate, triage, and escalate real-time security alerts.
        </p>
      </div>

      {/* Filter and Bulk Action Bar */}
      <div className="glass-card p-4 flex flex-col gap-4 lg:flex-row lg:items-center justify-between">
        {/* Left Search/Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search source IP, host name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8.5 pr-4 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-700 w-56 font-semibold"
            />
          </div>

          {/* Severity Filter */}
          <select
            value={severity}
            onChange={(e) => {
              setSeverity(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer"
          >
            <option value="">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer"
          >
            <option value="">All Statuses</option>
            <option value="new">New</option>
            <option value="acknowledged">Acknowledged</option>
            <option value="investigating">Investigating</option>
            <option value="resolved">Resolved</option>
            <option value="false_positive">False Positive</option>
          </select>
        </div>

        {/* Bulk Action Controls */}
        {selectedAlerts.length > 0 && (
          <div className="flex items-center gap-2 p-1.5 bg-purple-50 rounded-xl border border-purple-100 animate-slide-in">
            <span className="text-[10px] font-bold text-purple-900 px-2">
              {selectedAlerts.length} Selected
            </span>
            <button
              onClick={() => applyBulkAction('acknowledged')}
              className="px-3 py-1.5 text-[10px] font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg cursor-pointer transition-colors"
            >
              Acknowledge
            </button>
            <button
              onClick={() => applyBulkAction('resolved')}
              className="px-3 py-1.5 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer transition-colors"
            >
              Resolve
            </button>
          </div>
        )}
      </div>

      {/* Alerts Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-purple-500/5">
                <th className="p-4 w-10">
                  <input
                    type="checkbox"
                    onChange={handleSelectAll}
                    checked={
                      data?.items &&
                      data.items.length > 0 &&
                      selectedAlerts.length === data.items.length
                    }
                    className="rounded text-purple-600 focus:ring-purple-500"
                  />
                </th>
                <th className="p-4">Severity</th>
                <th className="p-4">Alert Details</th>
                <th className="p-4">Attacker IP</th>
                <th className="p-4">Host/Agent</th>
                <th className="p-4">Status</th>
                <th className="p-4">Triggered At</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-gray-400">
                    Querying real-time SIEM alerts stream...
                  </td>
                </tr>
              ) : !data?.items || data.items.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-gray-400">
                    No matching security alerts found.
                  </td>
                </tr>
              ) : (
                data.items.map((alert: any) => (
                  <tr key={alert.id} className="hover:bg-purple-500/5 transition-colors">
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={selectedAlerts.includes(alert.id)}
                        onChange={() => handleSelectOne(alert.id)}
                        className="rounded text-purple-600 focus:ring-purple-500"
                      />
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase ${severityBg(alert.severity)}`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="p-4 max-w-sm">
                      <div className="font-bold text-gray-800 line-clamp-1">{alert.title}</div>
                      <div className="text-[10px] text-gray-400 line-clamp-1">{alert.description}</div>
                    </td>
                    <td className="p-4 font-mono font-bold text-gray-600">
                      {alert.source_ip || 'N/A'}
                    </td>
                    <td className="p-4 text-gray-600 font-semibold flex items-center gap-1.5 mt-2">
                      <Server size={12} className="text-gray-400" />
                      {alert.agent_name}
                    </td>
                    <td className="p-4">
                      <span className="font-bold text-purple-950 uppercase text-[10px] bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-100">
                        {alert.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-gray-400">
                      {formatDate(alert.received_at)}
                    </td>
                    <td className="p-4 text-right space-x-2">
                      <button
                        onClick={() => setDetailAlertId(alert.id)}
                        className="p-1.5 rounded-lg hover:bg-purple-100 text-purple-600 transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye size={14} />
                      </button>
                      {alert.status !== 'investigating' && alert.status !== 'resolved' && (
                        <button
                          onClick={() => escalateMutation.mutate(alert.id)}
                          className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-600 transition-colors cursor-pointer"
                          title="Escalate to Incident"
                        >
                          <ShieldAlert size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {data?.pages > 1 && (
          <div className="p-4 bg-purple-500/5 border-t border-gray-100 flex items-center justify-between text-xs">
            <span className="text-gray-500 font-medium">
              Page {data.page} of {data.pages} ({data.total} total alerts)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(p + 1, data.pages))}
                disabled={page === data.pages}
                className="p-1.5 rounded-lg border bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Alert Detail Drawer (Slide-In Panel) */}
      {detailAlertId && (
        <>
          <div
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 transition-opacity"
            onClick={() => setDetailAlertId(null)}
          />
          <div className="fixed top-0 right-0 z-40 w-[550px] h-screen bg-white shadow-2xl flex flex-col border-l border-purple-500/10 animate-slide-in">
            {/* Drawer Header */}
            <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-purple-900 text-white">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold tracking-widest text-purple-200 uppercase">
                  Alert Details
                </span>
                <h3 className="font-bold text-sm leading-tight line-clamp-1">{detailAlert?.title}</h3>
              </div>
              <button
                onClick={() => setDetailAlertId(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Alert Status Card */}
              <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100/60 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-400 font-semibold block mb-1">Status</span>
                  <select
                    value={detailAlert?.status || 'new'}
                    onChange={(e) =>
                      updateAlertMutation.mutate({ id: detailAlertId, status: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border bg-white focus:outline-none"
                  >
                    <option value="new">New</option>
                    <option value="acknowledged">Acknowledged</option>
                    <option value="investigating">Investigating</option>
                    <option value="resolved">Resolved</option>
                    <option value="false_positive">False Positive</option>
                  </select>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block mb-1">Assigned Analyst</span>
                  <div className="py-2 px-3 border rounded-xl bg-white/70 font-semibold text-gray-700">
                    {detailAlert?.assigned_user?.full_name || 'Unassigned'}
                  </div>
                </div>
              </div>

              {/* Alert Details Checklist */}
              <div className="space-y-4">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  Indicators
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 border rounded-xl bg-gray-50">
                    <span className="text-gray-400 font-bold block">Source IP</span>
                    <span className="font-mono font-bold text-gray-700">{detailAlert?.source_ip || 'N/A'}</span>
                  </div>
                  <div className="p-3 border rounded-xl bg-gray-50">
                    <span className="text-gray-400 font-bold block">Destination IP</span>
                    <span className="font-mono font-bold text-gray-700">
                      {detailAlert?.dest_ip ? `${detailAlert.dest_ip}:${detailAlert.dest_port || ''}` : 'N/A'}
                    </span>
                  </div>
                  <div className="p-3 border rounded-xl bg-gray-50">
                    <span className="text-gray-400 font-bold block">Endpoint Agent</span>
                    <span className="font-semibold text-gray-700">{detailAlert?.agent_name || 'N/A'}</span>
                  </div>
                  <div className="p-3 border rounded-xl bg-gray-50">
                    <span className="text-gray-400 font-bold block">Log Source</span>
                    <span className="font-semibold text-gray-700">{detailAlert?.log_source || 'N/A'}</span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  Description
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  {detailAlert?.description || 'No description provided.'}
                </p>
              </div>

              {/* Raw JSON Log Viewer */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  Raw Event JSON Log
                </h4>
                <pre className="p-4 bg-gray-950 text-emerald-400 rounded-2xl font-mono text-[10px] overflow-x-auto shadow-inner border border-white/5 max-h-64">
                  {JSON.stringify(detailAlert?.raw_log, null, 2)}
                </pre>
              </div>
            </div>

            {/* Drawer Footer Escalation action */}
            {detailAlert?.status !== 'resolved' && (
              <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2.5">
                <button
                  onClick={() => escalateMutation.mutate(detailAlertId)}
                  className="px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <ShieldAlert size={14} />
                  Escalate Alert
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
