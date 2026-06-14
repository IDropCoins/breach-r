'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { useAuthStore } from '@/store/auth-store';
import { formatDate, severityBg } from '@/lib/utils';
import {
  Database,
  Plus,
  Search,
  CheckCircle,
  AlertOctagon,
  Trash2,
  X,
  Save,
  ShieldCheck,
  Globe,
  Hash,
  Link as LinkIcon,
  Mail
} from 'lucide-react';

export default function IocPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const isAdminOrAnalyst = user?.role === 'admin' || user?.role === 'analyst';

  // State
  const [activeTab, setActiveTab] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [checkValue, setCheckValue] = useState('');
  const [checkResult, setCheckResult] = useState<any | null>(null);

  // Form State
  const [iocType, setIocType] = useState('ip');
  const [value, setValue] = useState('');
  const [threatLevel, setThreatLevel] = useState('low');
  const [source, setSource] = useState('');
  const [description, setDescription] = useState('');
  const [expiresAt, setExpiresAt] = useState('');

  // 1. Fetch IOCs
  const { data: iocs, isLoading } = useQuery({
    queryKey: ['iocs', activeTab],
    queryFn: () =>
      apiClient.get<any[]>('/api/v1/iocs/', {
        ioc_type: activeTab || undefined,
      }),
  });

  // Mutations
  const createIocMutation = useMutation({
    mutationFn: (data: any) => apiClient.post('/api/v1/iocs/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['iocs'] });
      closeIocModal();
      alert('Indicators of Compromise created successfully.');
    },
    onError: (err: any) => alert(err.message || 'Failed to create IOC.'),
  });

  const deleteIocMutation = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/api/v1/iocs/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['iocs'] });
      alert('IOC removed from active threat feeds.');
    },
  });

  const checkIocMutation = useMutation({
    mutationFn: (val: string) => apiClient.post<any>('/api/v1/iocs/check', { value: val }),
    onSuccess: (data) => {
      setCheckResult(data);
    },
  });

  const openIocModal = () => {
    setIocType('ip');
    setValue('');
    setThreatLevel('low');
    setSource('');
    setDescription('');
    setExpiresAt('');
    setModalOpen(true);
  };

  const closeIocModal = () => {
    setModalOpen(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    createIocMutation.mutate({
      ioc_type: iocType,
      value,
      threat_level: threatLevel,
      source,
      description,
      expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
    });
  };

  const handleDelete = (id: string) => {
    if (!confirm('Are you sure you want to delete this IOC?')) return;
    deleteIocMutation.mutate(id);
  };

  const handleCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkValue.trim()) return;
    checkIocMutation.mutate(checkValue);
  };

  const getIocIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'ip':
        return <Globe size={14} className="text-blue-500" />;
      case 'domain':
        return <Globe size={14} className="text-teal-500" />;
      case 'hash_md5':
      case 'hash_sha256':
        return <Hash size={14} className="text-amber-500" />;
      case 'url':
        return <LinkIcon size={14} className="text-purple-500" />;
      case 'email':
        return <Mail size={14} className="text-pink-500" />;
      default:
        return <Database size={14} className="text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-purple-950">IOC Repository</h1>
          <p className="text-xs font-semibold text-gray-500">
            Indicators of Compromise database representing active threat intelligence logs.
          </p>
        </div>
        {isAdminOrAnalyst && (
          <button
            onClick={openIocModal}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 rounded-xl shadow cursor-pointer transition-all hover:scale-[1.01]"
          >
            <Plus size={16} />
            Add Threat Indicator
          </button>
        )}
      </div>

      {/* Main Grid: Checker & Feeds */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Quick check panel */}
        <div className="glass-card p-5 lg:col-span-1 h-fit flex flex-col gap-4">
          <div className="space-y-0.5">
            <h3 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
              IOC Value Checker
            </h3>
            <p className="text-[10px] text-gray-400 font-semibold">
              Cross-reference suspicious domains/hashes against threat logs.
            </p>
          </div>

          <form onSubmit={handleCheck} className="space-y-3">
            <input
              type="text"
              required
              placeholder="e.g. 185.220.101.4"
              value={checkValue}
              onChange={(e) => setCheckValue(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border focus:outline-none focus:border-purple-500 text-gray-700 font-semibold"
            />
            <button
              type="submit"
              disabled={checkIocMutation.isPending}
              className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              {checkIocMutation.isPending ? 'Verifying...' : 'Query Repository'}
            </button>
          </form>

          {/* Checker Result output */}
          {checkResult && (
            <div className="p-4.5 rounded-2xl border text-xs animate-fade-in flex flex-col gap-2 bg-purple-50/20">
              <div className="flex items-center gap-2">
                {checkResult.matched ? (
                  <>
                    <AlertOctagon size={16} className="text-red-500 shrink-0" />
                    <span className="font-bold text-red-600">THREAT IDENTIFIED</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={16} className="text-emerald-500 shrink-0" />
                    <span className="font-bold text-emerald-600">CLEAN INDICATOR</span>
                  </>
                )}
              </div>
              <p className="text-[10px] text-gray-500 leading-normal">
                {checkResult.matched
                  ? `Match found in active threat list: '${checkResult.ioc.description}'`
                  : 'No active indicators matched this search query.'}
              </p>
            </div>
          )}
        </div>

        {/* IOCs Listing */}
        <div className="lg:col-span-3 flex flex-col gap-4">
          {/* Tabs */}
          <div className="flex items-center gap-2 border-b border-gray-100 pb-1.5 overflow-x-auto text-xs font-bold text-gray-500">
            <button
              onClick={() => setActiveTab('')}
              className={`px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                activeTab === '' ? 'bg-purple-100 text-purple-900 shadow-sm' : 'hover:bg-purple-50'
              }`}
            >
              All Feeds
            </button>
            <button
              onClick={() => setActiveTab('ip')}
              className={`px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                activeTab === 'ip' ? 'bg-purple-100 text-purple-900 shadow-sm' : 'hover:bg-purple-50'
              }`}
            >
              IP Addresses
            </button>
            <button
              onClick={() => setActiveTab('domain')}
              className={`px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                activeTab === 'domain' ? 'bg-purple-100 text-purple-900 shadow-sm' : 'hover:bg-purple-50'
              }`}
            >
              Domains
            </button>
            <button
              onClick={() => setActiveTab('hash_sha256')}
              className={`px-3 py-2 rounded-lg cursor-pointer transition-colors ${
                activeTab === 'hash_sha256' ? 'bg-purple-100 text-purple-900 shadow-sm' : 'hover:bg-purple-50'
              }`}
            >
              File Hashes
            </button>
          </div>

          {/* Grid Card */}
          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse table-glass">
                <thead>
                  <tr className="border-b border-gray-100 text-[10px] text-gray-400 font-bold uppercase tracking-wider bg-purple-500/5">
                    <th className="p-4">Indicator Type</th>
                    <th className="p-4">Value</th>
                    <th className="p-4">Threat Level</th>
                    <th className="p-4">Intel Source</th>
                    <th className="p-4">Expiration</th>
                    {isAdminOrAnalyst && <th className="p-4 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-gray-400">
                        Querying indicators threat records...
                      </td>
                    </tr>
                  ) : !iocs || iocs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-gray-400">
                        No active indicators mapped.
                      </td>
                    </tr>
                  ) : (
                    iocs.map((ioc) => (
                      <tr key={ioc.id} className="hover:bg-purple-500/5 transition-colors">
                        <td className="p-4 flex items-center gap-2 font-semibold text-gray-600 mt-1">
                          {getIocIcon(ioc.ioc_type)}
                          <span className="uppercase text-[9px] font-bold tracking-wider">
                            {ioc.ioc_type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold text-gray-800 break-all max-w-[200px]">
                          {ioc.value}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 text-[9px] font-black rounded-full border uppercase ${severityBg(ioc.threat_level)}`}>
                            {ioc.threat_level}
                          </span>
                        </td>
                        <td className="p-4 text-gray-500 font-semibold">{ioc.source}</td>
                        <td className="p-4 font-mono text-gray-400">
                          {ioc.expires_at ? formatDate(ioc.expires_at).split(',')[0] : 'Never'}
                        </td>
                        {isAdminOrAnalyst && (
                          <td className="p-4 text-right">
                            <button
                              onClick={() => handleDelete(ioc.id)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 transition-colors cursor-pointer"
                              title="Delete Indicator"
                            >
                              <Trash2 size={14} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Add IOC Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-white rounded-3xl w-full max-w-[500px] shadow-2xl overflow-hidden border border-purple-500/10 flex flex-col">
            <div className="p-5 border-b border-gray-100 bg-purple-900 text-white flex justify-between items-center">
              <h3 className="font-black text-sm">Add Threat Indicator</h3>
              <button
                onClick={closeIocModal}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    Indicator Type
                  </label>
                  <select
                    value={iocType}
                    onChange={(e) => setIocType(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                  >
                    <option value="ip">IP Address</option>
                    <option value="domain">Domain Name</option>
                    <option value="hash_sha256">SHA256 Hash</option>
                    <option value="hash_md5">MD5 Hash</option>
                    <option value="url">URL Link</option>
                    <option value="email">Email Address</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                    Threat Level
                  </label>
                  <select
                    value={threatLevel}
                    onChange={(e) => setThreatLevel(e.target.value)}
                    className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Indicator Value
                </label>
                <input
                  type="text"
                  required
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder="e.g. malicious-c2-domain.ru"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-mono font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Intel Source
                </label>
                <input
                  type="text"
                  required
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g. Mandiant Threat Intel Feed"
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Description
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description of target threat operations linked to this indicator."
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs h-20"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-gray-400 uppercase ml-1">
                  Expiration Date (Optional)
                </label>
                <input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl focus:outline-none focus:border-purple-500 text-xs font-semibold text-gray-600"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={closeIocModal}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold transition-all shadow cursor-pointer flex items-center gap-1.5"
                >
                  <Save size={14} />
                  Save Indicator
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
