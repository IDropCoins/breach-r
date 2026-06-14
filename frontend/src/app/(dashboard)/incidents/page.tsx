'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { formatDate, severityBg } from '@/lib/utils';
import {
  AlertTriangle,
  Plus,
  X,
  Save,
  CheckCircle,
  Clock,
  User,
  Shield,
  FileText,
  Bookmark,
  ExternalLink
} from 'lucide-react';

export default function IncidentsPage() {
  const queryClient = useQueryClient();

  // State
  const [activeStatus, setActiveStatus] = useState('');
  const [activeSeverity, setActiveSeverity] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedIncId, setSelectedIncId] = useState<string | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('low');
  const [selectedAlerts, setSelectedAlerts] = useState<string[]>([]);
  const [selectedMitre, setSelectedMitre] = useState<string[]>([]);

  // 1. Fetch Incidents
  const { data: incidentsData, isLoading } = useQuery({
    queryKey: ['incidents', activeStatus, activeSeverity],
    queryFn: () =>
      apiClient.get<any>('/api/v1/incidents/', {
        status: activeStatus || undefined,
        severity: activeSeverity || undefined,
      }),
  });

  // 2. Fetch Selected Incident Details
  const { data: selectedIncident } = useQuery({
    queryKey: ['incident-details', selectedIncId],
    queryFn: () => apiClient.get<any>(`/api/v1/incidents/${selectedIncId}`),
    enabled: !!selectedIncId,
  });

  // 3. Fetch Alerts list (for linking when creating incident)
  const { data: alertsData } = useQuery({
    queryKey: ['unresolved-alerts-link'],
    queryFn: () => apiClient.get<any>('/api/v1/alerts/', { status: 'new', size: 50 }),
    enabled: createModalOpen,
  });

  // 4. Fetch MITRE Techniques (for linking when creating incident)
  const { data: mitreData } = useQuery({
    queryKey: ['mitre-techniques-link'],
    queryFn: () => apiClient.get<any[]>('/api/v1/mitre/techniques'),
    enabled: createModalOpen,
  });

  // Mutations
  const createIncidentMutation = useMutation({
    mutationFn: (data: any) => apiClient.post('/api/v1/incidents/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      closeCreateModal();
      alert('Security Incident opened and logged.');
    },
  });

  const updateIncidentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiClient.patch(`/api/v1/incidents/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      if (selectedIncId) {
        queryClient.invalidateQueries({ queryKey: ['incident-details', selectedIncId] });
      }
      alert('Incident status updated.');
    },
  });

  const addMitreMutation = useMutation({
    mutationFn: ({ incidentId, techId }: { incidentId: string; techId: string }) =>
      apiClient.post(`/api/v1/incidents/${incidentId}/mitre?technique_id=${techId}`),
    onSuccess: () => {
      if (selectedIncId) {
        queryClient.invalidateQueries({ queryKey: ['incident-details', selectedIncId] });
      }
    },
  });

  const closeCreateModal = () => {
    setCreateModalOpen(false);
    setTitle('');
    setDescription('');
    setSeverity('low');
    setSelectedAlerts([]);
    setSelectedMitre([]);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createIncidentMutation.mutate({
      title,
      description,
      severity,
      alert_ids: selectedAlerts,
      mitre_technique_ids: selectedMitre,
    });
  };

  const incidentLifecycle = [
    { key: 'detected', label: 'Detected' },
    { key: 'investigating', label: 'Investigating' },
    { key: 'contained', label: 'Contained' },
    { key: 'eradicated', label: 'Eradicated' },
    { key: 'resolved', label: 'Resolved' },
    { key: 'closed', label: 'Closed' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-purple-950">Incident Response</h1>
          <p className="text-xs font-semibold text-gray-500">
            Escalate alerts, orchestrate incident lifecycle response, and map attacker MITRE tactics.
          </p>
        </div>
        <button
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow cursor-pointer transition-all hover:scale-[1.01]"
        >
          <Plus size={16} />
          Create Incident Case
        </button>
      </div>

      {/* Filter and stats row */}
      <div className="glass-card p-4 flex flex-wrap items-center gap-3">
        <select
          value={activeStatus}
          onChange={(e) => setActiveStatus(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer"
        >
          <option value="">All Lifecycles</option>
          {incidentLifecycle.map((st) => (
            <option key={st.key} value={st.key}>
              {st.label}
            </option>
          ))}
        </select>

        <select
          value={activeSeverity}
          onChange={(e) => setActiveSeverity(e.target.value)}
          className="px-3 py-2 text-xs rounded-xl bg-white border border-purple-500/10 focus:outline-none focus:border-purple-500/30 text-gray-600 font-semibold cursor-pointer"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* Incident cases cards container */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full p-16 text-center text-xs text-gray-400 font-semibold">
            Querying active Incident Response caseload...
          </div>
        ) : !incidentsData?.items || incidentsData.items.length === 0 ? (
          <div className="col-span-full p-16 text-center text-xs text-gray-400">
            No incident tickets logged.
          </div>
        ) : (
          incidentsData.items.map((inc: any) => (
            <div
              key={inc.id}
              onClick={() => setSelectedIncId(inc.id)}
              className="glass-card p-5 cursor-pointer flex flex-col justify-between min-h-[200px]"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-mono text-[10px] font-bold text-gray-400 uppercase">
                    {inc.incident_number}
                  </span>
                  <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase ${severityBg(inc.severity)}`}>
                    {inc.severity}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-purple-950 line-clamp-1">{inc.title}</h3>
                <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                  {inc.description}
                </p>
              </div>

              {/* Footer lifecycle state */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-between mt-4">
                <div className="flex items-center gap-1.5 text-xs">
                  <Clock size={14} className="text-gray-400" />
                  <span className="font-bold text-purple-950 uppercase text-[9px] bg-purple-50 px-2 py-0.5 rounded-lg border border-purple-100">
                    {inc.status}
                  </span>
                </div>
                <span className="text-[10px] text-gray-400 font-semibold">
                  {formatDate(inc.detected_at).split(',')[0]}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Incident Detail Drawer */}
      {selectedIncId && (
        <>
          <div
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 transition-opacity"
            onClick={() => setSelectedIncId(null)}
          />
          <div className="fixed top-0 right-0 z-40 w-[600px] h-screen bg-white shadow-2xl flex flex-col border-l border-purple-500/10 animate-slide-in">
            {/* Header */}
            <div className="p-5 border-b border-gray-100 bg-purple-900 text-white flex justify-between items-center">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold tracking-widest text-purple-200 uppercase font-mono">
                  {selectedIncident?.incident_number}
                </span>
                <h3 className="font-bold text-sm leading-tight">{selectedIncident?.title}</h3>
              </div>
              <button
                onClick={() => setSelectedIncId(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Details Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Lifecycle Stage dropdown */}
              <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100/60 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-gray-400 font-semibold block mb-1">Lifecycle Status</span>
                  <select
                    value={selectedIncident?.status || 'detected'}
                    onChange={(e) =>
                      updateIncidentMutation.mutate({
                        id: selectedIncId,
                        data: { status: e.target.value },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border bg-white focus:outline-none"
                  >
                    {incidentLifecycle.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="text-gray-400 font-semibold block mb-1">Owner Analyst</span>
                  <div className="py-2 px-3 border rounded-xl bg-white/70 font-semibold text-gray-700">
                    {selectedIncident?.assigned_user?.full_name || 'Unassigned'}
                  </div>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  Description
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  {selectedIncident?.description}
                </p>
              </div>

              {/* Linked Alerts */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  Linked Security Alerts ({selectedIncident?.alerts?.length || 0})
                </h4>
                {selectedIncident?.alerts?.length === 0 ? (
                  <div className="text-xs text-gray-400">No alerts linked to this incident.</div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {selectedIncident?.alerts.map((al: any) => (
                      <div
                        key={al.id}
                        className="p-3 border rounded-xl bg-gray-50 flex items-center justify-between text-xs"
                      >
                        <div className="space-y-0.5">
                          <span className="font-bold text-gray-800 line-clamp-1">{al.title}</span>
                          <span className="text-[10px] text-gray-400 font-mono">IP: {al.source_ip}</span>
                        </div>
                        <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase shrink-0 ${severityBg(al.severity)}`}>
                          {al.severity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* MITRE Techniques Coverage */}
              <div className="space-y-3">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  MITRE ATT&CK Techniques Mapped
                </h4>
                {selectedIncident?.mitre_techniques?.length === 0 ? (
                  <div className="text-xs text-gray-400">No MITRE tactics mapped.</div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedIncident?.mitre_techniques.map((mt: any) => (
                      <span
                        key={mt.technique_id}
                        className="px-2 py-1 bg-purple-50 text-purple-900 border border-purple-100 rounded-lg text-[10px] font-bold font-mono"
                      >
                        {mt.technique_id} - {mt.technique_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Create Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-[550px] shadow-2xl overflow-hidden border border-purple-500/10 flex flex-col max-h-[85vh]">
            <div className="p-5 border-b border-gray-100 bg-purple-900 text-white flex justify-between items-center">
              <h3 className="font-black text-sm">Create Incident Ticket</h3>
              <button
                onClick={closeCreateModal}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 flex-1 overflow-y-auto">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Incident Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Host credential compromise & AD scan"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Description
                </label>
                <textarea
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe target indicators, threat impact, and response timeline steps."
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs h-20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Severity Level
                </label>
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>

              {/* Link Alerts list */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Link Unresolved Alerts
                </label>
                <div className="max-h-28 overflow-y-auto border rounded-xl p-2 bg-gray-50 flex flex-col gap-1.5 text-xs">
                  {!alertsData?.items || alertsData.items.length === 0 ? (
                    <div className="text-[10px] text-gray-400 p-2">No active alerts to link.</div>
                  ) : (
                    alertsData.items.map((al: any) => (
                      <label key={al.id} className="flex items-center gap-2 cursor-pointer p-1">
                        <input
                          type="checkbox"
                          checked={selectedAlerts.includes(al.id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedAlerts((prev) => [...prev, al.id]);
                            else setSelectedAlerts((prev) => prev.filter((x) => x !== al.id));
                          }}
                          className="rounded text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
                        />
                        <span className="line-clamp-1">{al.title} ({al.source_ip})</span>
                      </label>
                    ))
                  )}
                </div>
              </div>

              {/* Link MITRE techniques */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Link MITRE techniques
                </label>
                <div className="max-h-28 overflow-y-auto border rounded-xl p-2 bg-gray-50 flex flex-col gap-1.5 text-xs">
                  {!mitreData || mitreData.length === 0 ? (
                    <div className="text-[10px] text-gray-400 p-2">No techniques available.</div>
                  ) : (
                    mitreData.map((mt: any) => (
                      <label key={mt.technique_id} className="flex items-center gap-2 cursor-pointer p-1">
                        <input
                          type="checkbox"
                          checked={selectedMitre.includes(mt.technique_id)}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedMitre((prev) => [...prev, mt.technique_id]);
                            else setSelectedMitre((prev) => prev.filter((x) => x !== mt.technique_id));
                          }}
                          className="rounded text-purple-600 focus:ring-purple-500 w-3.5 h-3.5"
                        />
                        <span className="font-mono">{mt.technique_id}</span> - {mt.technique_name}
                      </label>
                    ))
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Save size={14} />
                  Open Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
