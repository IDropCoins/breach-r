'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { BarChart3, FileText, Download, Calendar, Activity, ShieldAlert, Award } from 'lucide-react';

export default function ReportsPage() {
  // Date Ranges (default past 7 days)
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().substring(0, 10)
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().substring(0, 10));

  // 1. Fetch Report Summary Metrics
  const { data: summary, isLoading } = useQuery({
    queryKey: ['report-summary', startDate, endDate],
    queryFn: () =>
      apiClient.get<any>('/api/v1/reports/summary', {
        start: new Date(startDate).toISOString(),
        end: new Date(endDate).toISOString(),
      }),
  });

  const handleDownload = (format: string, type: string) => {
    // Construct download link
    const startStr = new Date(startDate).toISOString();
    const endStr = new Date(endDate).toISOString();
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const downloadUrl = `${apiUrl}/api/v1/reports/export?format=${format}&type=${type}&start=${startStr}&end=${endStr}`;
    
    // Trigger download in new window/iframe
    window.open(downloadUrl, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-purple-950">System Reports</h1>
        <p className="text-xs font-semibold text-gray-500">
          Generate security performance summary indicators and download logs exports.
        </p>
      </div>

      {/* Date selector card */}
      <div className="glass-card p-5 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-600">
          <Calendar size={16} className="text-purple-600" />
          <span>Report timeframe</span>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold text-gray-600"
          />
          <span className="text-xs text-gray-400 font-bold">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold text-gray-600"
          />
        </div>
      </div>

      {/* Main Grid: KPI Summary & Download options */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* KPI Preview */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card p-6 flex flex-col justify-between min-h-[300px]">
            <div>
              <h3 className="font-bold text-xs text-purple-950 uppercase tracking-wider mb-6">
                Caseload Summary Metrics
              </h3>

              {isLoading ? (
                <div className="py-12 text-center text-xs text-gray-400 font-semibold">
                  Compiling threat metadata aggregates...
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Item 1 */}
                  <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100/60 text-center flex flex-col justify-center gap-1.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">
                      Total Alerts Logged
                    </span>
                    <span className="text-3xl font-black font-mono text-purple-950 mt-1">
                      {summary?.total_alerts}
                    </span>
                  </div>

                  {/* Item 2 */}
                  <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100/60 text-center flex flex-col justify-center gap-1.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">
                      Incidents Escalated
                    </span>
                    <span className="text-3xl font-black font-mono text-amber-700 mt-1">
                      {summary?.total_incidents}
                    </span>
                  </div>

                  {/* Item 3 */}
                  <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100/60 text-center flex flex-col justify-center gap-1.5">
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider leading-none">
                      Incidents Resolved
                    </span>
                    <span className="text-3xl font-black font-mono text-emerald-700 mt-1">
                      {summary?.resolved_incidents}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Severity aggregate details */}
            {!isLoading && summary && (
              <div className="pt-6 border-t border-gray-100 grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div>
                  <span className="text-[9px] font-bold text-gray-400 uppercase">Critical</span>
                  <div className="font-mono font-bold text-red-600">{summary.severity_counts.critical}</div>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-gray-400 uppercase">High</span>
                  <div className="font-mono font-bold text-amber-600">{summary.severity_counts.high}</div>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-gray-400 uppercase">Medium</span>
                  <div className="font-mono font-bold text-blue-600">{summary.severity_counts.medium}</div>
                </div>
                <div>
                  <span className="text-[9px] font-bold text-gray-400 uppercase">Low</span>
                  <div className="font-mono font-bold text-emerald-600">{summary.severity_counts.low}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Download feeds options */}
        <div className="glass-card p-5 h-fit flex flex-col gap-6">
          <div className="space-y-0.5">
            <h3 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
              Export Datasets
            </h3>
            <p className="text-[10px] text-gray-400 font-semibold">
              Select format to export historical tables.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {/* Export 1: Alerts */}
            <div className="p-4.5 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldAlert size={16} className="text-purple-600" />
                <span className="text-xs font-bold text-gray-700">Security Alerts Stream</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleDownload('json', 'alerts')}
                  className="flex-1 py-2 bg-white hover:bg-gray-100 text-gray-600 rounded-xl border border-gray-200 text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download size={12} />
                  JSON
                </button>
                <button
                  onClick={() => handleDownload('csv', 'alerts')}
                  className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download size={12} />
                  CSV
                </button>
              </div>
            </div>

            {/* Export 2: Incidents */}
            <div className="p-4.5 rounded-2xl bg-gray-50 border border-gray-100 space-y-3">
              <div className="flex items-center gap-2">
                <BarChart3 size={16} className="text-purple-600" />
                <span className="text-xs font-bold text-gray-700">Incident Cases Logs</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleDownload('json', 'incidents')}
                  className="flex-1 py-2 bg-white hover:bg-gray-100 text-gray-600 rounded-xl border border-gray-200 text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download size={12} />
                  JSON
                </button>
                <button
                  onClick={() => handleDownload('csv', 'incidents')}
                  className="flex-1 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download size={12} />
                  CSV
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
