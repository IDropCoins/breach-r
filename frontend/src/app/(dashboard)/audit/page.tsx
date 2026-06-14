'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import { ScrollText, Filter, ChevronLeft, ChevronRight, User, Globe } from 'lucide-react';

export default function AuditPage() {
  // Filters
  const [userId, setUserId] = useState('');
  const [action, setAction] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [page, setPage] = useState(1);

  // 1. Fetch Audit Trail List
  const { data, isLoading } = useQuery({
    queryKey: ['audit-trail', userId, action, resourceType, page],
    queryFn: () =>
      apiClient.get<any>('/api/v1/audit/', {
        user_id: userId || undefined,
        action: action || undefined,
        resource_type: resourceType || undefined,
        page,
        size: 20,
      }),
  });

  // 2. Fetch Users (for dropdown filter options)
  const { data: users } = useQuery({
    queryKey: ['audit-users'],
    queryFn: () => apiClient.get<any[]>('/api/v1/users/'),
  });

  const getActionColor = (act: string) => {
    if (act.includes('delete')) return 'bg-red-500';
    if (act.includes('create') || act.includes('escalate')) return 'bg-purple-600';
    if (act.includes('login')) return 'bg-emerald-600';
    return 'bg-blue-600';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-purple-950">Audit Trail</h1>
        <p className="text-xs font-semibold text-gray-500">
          Track security analyst actions, alert classifications, incident responses, and user updates.
        </p>
      </div>

      {/* Filter panel */}
      <div className="glass-card p-4 flex flex-wrap items-center gap-3">
        <select
          value={userId}
          onChange={(e) => {
            setUserId(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer w-48"
        >
          <option value="">All Users</option>
          {users?.map((u) => (
            <option key={u.id} value={u.id}>
              {u.full_name} ({u.role})
            </option>
          ))}
        </select>

        <select
          value={action}
          onChange={(e) => {
            setAction(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer w-44"
        >
          <option value="">All Actions</option>
          <option value="login">Login</option>
          <option value="logout">Logout</option>
          <option value="update_alert">Update Alert</option>
          <option value="escalate_alert">Escalate Alert</option>
          <option value="create_incident">Create Incident</option>
          <option value="update_incident">Update Incident</option>
          <option value="create_detection_rule">Create Rule</option>
          <option value="update_detection_rule">Update Rule</option>
          <option value="delete_detection_rule">Delete Rule</option>
          <option value="create_ioc">Create IOC</option>
          <option value="delete_ioc">Delete IOC</option>
          <option value="create_user">Create User</option>
          <option value="delete_user">Delete User</option>
        </select>

        <select
          value={resourceType}
          onChange={(e) => {
            setResourceType(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer w-44"
        >
          <option value="">All Resource Types</option>
          <option value="User">User</option>
          <option value="Alert">Alert</option>
          <option value="Incident">Incident</option>
          <option value="DetectionRule">Detection Rule</option>
          <option value="IOC">IOC Indicator</option>
        </select>
      </div>

      {/* Timeline entries list */}
      <div className="space-y-4 max-w-[850px] mx-auto relative pl-6 before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-0.5 before:bg-gray-200">
        {isLoading ? (
          <div className="glass-card p-8 text-center text-xs text-gray-400 font-semibold">
            Querying administrative system audit trail...
          </div>
        ) : !data?.items || data.items.length === 0 ? (
          <div className="glass-card p-8 text-center text-xs text-gray-400">
            No audit logs match these filter queries.
          </div>
        ) : (
          data.items.map((entry: any) => (
            <div key={entry.id} className="relative group">
              {/* Vertical line connector bullet */}
              <div
                className={`absolute left-[-21px] top-4 w-2.5 h-2.5 rounded-full border border-white ring-4 ring-purple-100/50 shadow-sm transition-transform group-hover:scale-125 ${getActionColor(
                  entry.action
                )}`}
              />

              {/* Glass entry card */}
              <div className="glass-card p-4 flex flex-col gap-2.5 md:flex-row md:items-center justify-between hover:bg-white transition-colors">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-gray-800">
                      {entry.user?.full_name || 'System Auto-Engine'}
                    </span>
                    <span className="text-[10px] text-gray-400 font-semibold">
                      ({entry.user?.email || 'SYSTEM'})
                    </span>
                  </div>
                  <p className="text-xs text-gray-600">
                    Performed action:{' '}
                    <span className="font-bold text-purple-950 uppercase text-[10px] bg-purple-50 px-1.5 py-0.5 rounded border border-purple-100/50 font-mono">
                      {entry.action.replace('_', ' ')}
                    </span>{' '}
                    on {entry.resource_type} (ID: <span className="font-mono text-gray-500 font-semibold">{entry.resource_id || 'N/A'}</span>)
                  </p>
                  
                  {/* Detailed changes print */}
                  {entry.changes && Object.keys(entry.changes).length > 0 && (
                    <div className="text-[10px] text-gray-500 bg-gray-50/50 p-2 rounded-lg border border-gray-100/60 max-w-lg mt-1 font-mono break-all line-clamp-2">
                      Changes: {JSON.stringify(entry.changes)}
                    </div>
                  )}
                </div>

                <div className="flex flex-col text-right shrink-0 md:pl-4">
                  <span className="text-[10px] text-gray-400 font-mono font-semibold">
                    {formatDate(entry.created_at)}
                  </span>
                  {entry.ip_address && (
                    <span className="text-[9px] text-purple-500 font-mono font-bold mt-0.5">
                      IP: {entry.ip_address}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination Footer */}
      {data?.pages > 1 && (
        <div className="max-w-[850px] mx-auto pt-2 flex items-center justify-between text-xs font-semibold text-gray-500">
          <span>
            Page {data.page} of {data.pages}
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, data.pages))}
              disabled={page === data.pages}
              className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
