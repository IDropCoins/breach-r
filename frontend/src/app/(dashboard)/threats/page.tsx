'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatDate, severityBg } from '@/lib/utils';
import { Shield, Plus, ToggleLeft, ToggleRight, Trash2, Edit, X, Save } from 'lucide-react';

export default function ThreatsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isAdminOrAnalyst = user?.role === 'admin' || user?.role === 'analyst';
  const isAdmin = user?.role === 'admin';

  // Modal States
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<any | null>(null);

  // Form States
  const [ruleId, setRuleId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logic, setLogic] = useState('');
  const [severity, setSeverity] = useState('low');
  const [action, setAction] = useState('alert');

  // 1. Fetch Rules
  const { data: rules, isLoading } = useQuery({
    queryKey: ['detection-rules'],
    queryFn: () => apiClient.get<any[]>('/api/v1/detection-rules/'),
  });

  // Mutations
  const createRuleMutation = useMutation({
    mutationFn: (data: any) => apiClient.post('/api/v1/detection-rules/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['detection-rules'] });
      closeFormModal();
      alert('Detection rule created successfully.');
    },
    onError: (err: any) => alert(err.message || 'Failed to create rule.'),
  });

  const updateRuleMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiClient.patch(`/api/v1/detection-rules/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['detection-rules'] });
      closeFormModal();
      alert('Detection rule updated successfully.');
    },
    onError: (err: any) => alert(err.message || 'Failed to update rule.'),
  });

  const deleteRuleMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/v1/detection-rules/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['detection-rules'] });
      alert('Detection rule deleted.');
    },
  });

  const toggleRuleMutation = useMutation({
    mutationFn: ({ id, is_enabled }: { id: string; is_enabled: boolean }) =>
      apiClient.patch(`/api/v1/detection-rules/${id}`, { is_enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['detection-rules'] });
    },
  });

  const openCreateModal = () => {
    setEditingRule(null);
    setRuleId('');
    setName('');
    setDescription('');
    setLogic('');
    setSeverity('low');
    setAction('alert');
    setModalOpen(true);
  };

  const openEditModal = (rule: any) => {
    setEditingRule(rule);
    setRuleId(rule.id);
    setName(rule.name);
    setDescription(rule.description || '');
    setLogic(rule.logic);
    setSeverity(rule.severity);
    setAction(rule.action);
    setModalOpen(true);
  };

  const closeFormModal = () => {
    setModalOpen(false);
    setEditingRule(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      id: ruleId,
      name,
      description,
      logic,
      severity,
      action,
    };

    if (editingRule) {
      updateRuleMutation.mutate({ id: editingRule.id, data: payload });
    } else {
      createRuleMutation.mutate(payload);
    }
  };

  const handleDelete = (id: string) => {
    if (!confirm('Are you sure you want to delete this detection rule?')) return;
    deleteRuleMutation.mutate(id);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-purple-950">Threat Detection</h1>
          <p className="text-xs font-semibold text-gray-500">
            Define, deploy, and manage alert conditions matching SIEM security rules.
          </p>
        </div>
        {isAdminOrAnalyst && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow cursor-pointer transition-all hover:scale-[1.01]"
          >
            <Plus size={16} />
            Create Rule
          </button>
        )}
      </div>

      {/* Rules Grid/Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse table-glass">
            <thead>
              <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-purple-500/5">
                <th className="p-4 w-12">Active</th>
                <th className="p-4 w-40">Rule ID</th>
                <th className="p-4">Name</th>
                <th className="p-4">Severity</th>
                <th className="p-4">Trigger Count</th>
                <th className="p-4">Deployment Time</th>
                {isAdminOrAnalyst && <th className="p-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-gray-400">
                    Retrieving detection rules...
                  </td>
                </tr>
              ) : !rules || rules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-gray-400">
                    No rules deployed.
                  </td>
                </tr>
              ) : (
                rules.map((rule) => (
                  <tr key={rule.id} className="hover:bg-purple-500/5 transition-colors">
                    <td className="p-4">
                      <button
                        onClick={() =>
                          isAdminOrAnalyst &&
                          toggleRuleMutation.mutate({ id: rule.id, is_enabled: !rule.is_enabled })
                        }
                        disabled={!isAdminOrAnalyst}
                        className={`text-gray-400 hover:text-purple-600 transition-colors ${
                          isAdminOrAnalyst ? 'cursor-pointer' : 'opacity-70'
                        }`}
                      >
                        {rule.is_enabled ? (
                          <ToggleRight size={28} className="text-purple-600" />
                        ) : (
                          <ToggleLeft size={28} className="text-gray-300" />
                        )}
                      </button>
                    </td>
                    <td className="p-4 font-mono font-bold text-gray-500">{rule.id}</td>
                    <td className="p-4">
                      <div className="font-bold text-gray-800">{rule.name}</div>
                      <div className="text-[10px] text-gray-400 max-w-sm line-clamp-1">
                        {rule.description}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase ${severityBg(rule.severity)}`}>
                        {rule.severity}
                      </span>
                    </td>
                    <td className="p-4 font-mono font-bold text-gray-700">{rule.trigger_count}</td>
                    <td className="p-4 font-mono text-gray-400">{formatDate(rule.created_at)}</td>
                    {isAdminOrAnalyst && (
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => openEditModal(rule)}
                          className="p-1.5 rounded-lg hover:bg-purple-100 text-purple-600 transition-colors cursor-pointer"
                          title="Edit Rule"
                        >
                          <Edit size={14} />
                        </button>
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(rule.id)}
                            className="p-1.5 rounded-lg hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                            title="Delete Rule"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-[550px] shadow-2xl overflow-hidden border border-purple-500/10 flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-100 bg-purple-900 text-white flex justify-between items-center">
              <h3 className="font-black text-sm">
                {editingRule ? 'Edit Detection Rule' : 'New Detection Rule'}
              </h3>
              <button
                onClick={closeFormModal}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="p-5 space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    Rule ID / Identifier
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingRule}
                    value={ruleId}
                    onChange={(e) => setRuleId(e.target.value)}
                    placeholder="RULE-SSH-BRUTE"
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-mono font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    Rule Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="SSH Brute Force Attempt"
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide a detailed description of the threat signature and indicators."
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs h-20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Detection Logic / Sigma Query
                </label>
                <textarea
                  required
                  value={logic}
                  onChange={(e) => setLogic(e.target.value)}
                  placeholder="select count(*) from logs where source='auth'..."
                  className="w-full p-3 bg-gray-950 text-emerald-400 rounded-xl focus:outline-none font-mono text-[10px] h-28"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    Trigger Action
                  </label>
                  <input
                    type="text"
                    required
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Save size={14} />
                  Save Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
