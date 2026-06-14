'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useWebSocket } from '@/hooks/use-websocket';
import { formatDate } from '@/lib/utils';
import { Search, Filter, Database, Server, ChevronDown, ChevronUp } from 'lucide-react';

export default function LogsPage() {
  // States
  const [search, setSearch] = useState<string>('');
  const [source, setSource] = useState<string>('');
  const [level, setLevel] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // 1. Fetch Logs
  const { data, isLoading } = useQuery({
    queryKey: ['logs', search, source, level, page],
    queryFn: () =>
      apiClient.get<any>('/api/v1/logs/', {
        search: search || undefined,
        source: source || undefined,
        level: level || undefined,
        page,
        size: 30,
      }),
  });

  // 2. Fetch Sources for Filter Dropdown
  const { data: sourcesData } = useQuery({
    queryKey: ['log-sources'],
    queryFn: () => apiClient.get<any[]>('/api/v1/logs/sources'),
  });

  // WebSocket Live Updates
  useWebSocket({
    onMessage: (message) => {
      // Invalidate on new log entries if on page 1
      if ((message as any).event === 'log_new') {
        if (page === 1) {
          queryClient.invalidateQueries({ queryKey: ['logs'] });
          queryClient.invalidateQueries({ queryKey: ['log-sources'] });
        }
      }
    },
  });

  const toggleRow = (id: string) => {
    setExpandedLogId(expandedLogId === id ? null : id);
  };

  const logLevelColor = (lvl: string) => {
    const colors: Record<string, string> = {
      debug: 'text-gray-400 border-gray-200 bg-gray-50',
      info: 'text-blue-600 border-blue-100 bg-blue-50',
      warning: 'text-amber-600 border-amber-100 bg-amber-50',
      error: 'text-red-500 border-red-100 bg-red-50',
      critical: 'text-red-700 border-red-200 bg-red-100 font-bold',
    };
    return colors[lvl.toLowerCase()] || 'text-gray-500 bg-gray-50';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-purple-950">Log Explorer</h1>
        <p className="text-xs font-semibold text-gray-500">
          Query, filter, and inspect raw event logs ingested across core infrastructure.
        </p>
      </div>

      {/* Query Filter Bar */}
      <div className="glass-card p-4 flex flex-col gap-4 lg:flex-row lg:items-center">
        {/* Search */}
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search query, message terms, source IPs, hostname..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-8.5 pr-4 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-700 font-semibold"
          />
        </div>

        {/* Source Dropdown */}
        <select
          value={source}
          onChange={(e) => {
            setSource(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer w-44"
        >
          <option value="">All Log Sources</option>
          {sourcesData?.map((s) => (
            <option key={s.source} value={s.source}>
              {s.source.toUpperCase()} ({s.count})
            </option>
          ))}
        </select>

        {/* Level Dropdown */}
        <select
          value={level}
          onChange={(e) => {
            setLevel(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer w-44"
        >
          <option value="">All Log Levels</option>
          <option value="debug">DEBUG</option>
          <option value="info">INFO</option>
          <option value="warning">WARNING</option>
          <option value="error">ERROR</option>
          <option value="critical">CRITICAL</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-glass">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-purple-500/5">
                <th className="p-3 w-8"></th>
                <th className="p-3 w-40">Timestamp</th>
                <th className="p-3 w-28">Source</th>
                <th className="p-3 w-24">Level</th>
                <th className="p-3 w-36">Host / IP</th>
                <th className="p-3">Log Message</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs font-mono">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-gray-400 font-sans">
                    Searching raw ingested logs...
                  </td>
                </tr>
              ) : !data?.items || data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-gray-400 font-sans">
                    No log records match your queries.
                  </td>
                </tr>
              ) : (
                data.items.map((log: any) => {
                  const isExpanded = expandedLogId === log.id;
                  return (
                    <>
                      <tr
                        key={log.id}
                        onClick={() => toggleRow(log.id)}
                        className="hover:bg-purple-500/5 transition-colors cursor-pointer select-none"
                      >
                        <td className="p-3 text-center text-gray-400">
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </td>
                        <td className="p-3 text-gray-400">{formatDate(log.timestamp)}</td>
                        <td className="p-3 text-purple-900 font-bold uppercase text-[10px]">
                          {log.source}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded border text-[9px] font-bold uppercase ${logLevelColor(log.log_level)}`}>
                            {log.log_level}
                          </span>
                        </td>
                        <td className="p-3 font-semibold text-gray-700">
                          {log.hostname}
                          {log.source_ip && <div className="text-[10px] text-gray-400">{log.source_ip}</div>}
                        </td>
                        <td className="p-3 text-gray-600 line-clamp-1 align-middle mt-1">
                          {log.message}
                        </td>
                      </tr>

                      {/* Expanded Section */}
                      {isExpanded && (
                        <tr className="bg-purple-500/5">
                          <td></td>
                          <td colSpan={5} className="p-4">
                            <div className="space-y-3 font-sans">
                              {/* Full Message */}
                              <div className="space-y-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                                  Full Message String
                                </span>
                                <div className="p-3 bg-white border rounded-xl font-mono text-xs text-gray-800 break-all select-all shadow-inner">
                                  {log.message}
                                </div>
                              </div>
                              {/* Metadata JSON */}
                              <div className="space-y-1">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">
                                  Log Metadata Fields
                                </span>
                                <pre className="p-4 bg-gray-950 text-emerald-400 rounded-xl font-mono text-[10px] overflow-x-auto shadow-inner border border-white/5">
                                  {JSON.stringify(log.metadata_, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {data?.pages > 1 && (
          <div className="p-4 bg-purple-500/5 border-t border-gray-100 flex items-center justify-between text-xs font-sans">
            <span className="text-gray-500 font-medium">
              Page {data.page} of {data.pages} ({data.total} total log records)
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Prev
              </button>
              <button
                onClick={() => setPage((p) => Math.min(p + 1, data.pages))}
                disabled={page === data.pages}
                className="p-1.5 rounded-lg border bg-white hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
