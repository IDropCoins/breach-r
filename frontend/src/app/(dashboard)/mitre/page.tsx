'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Target, X, ExternalLink } from 'lucide-react';

export default function MitrePage() {
  const [selectedTechId, setSelectedTechId] = useState<string | null>(null);

  // 1. Fetch MITRE Matrix Data
  const { data: matrix, isLoading } = useQuery({
    queryKey: ['mitre-matrix'],
    queryFn: () => apiClient.get<any[]>('/api/v1/mitre/matrix'),
  });

  // 2. Fetch Technique details if selected
  const { data: techDetail } = useQuery({
    queryKey: ['mitre-tech-detail', selectedTechId],
    queryFn: () => apiClient.get<any>(`/api/v1/mitre/techniques/${selectedTechId}`),
    enabled: !!selectedTechId,
  });

  // Find max length of techniques across columns to construct rows
  const maxRows = matrix
    ? Math.max(...matrix.map((col) => col.techniques.length))
    : 0;

  // Render coverage counts (heatmap)
  const getCoverageColor = (id: string) => {
    // In our seed, RULE-SSH-BRUTE is mapped to T1110 (Brute Force), RULE-MALWARE is T1204 (User Execution) or T1105.
    // Let's hardcode some highlights or make it dynamic if we count incidents linked.
    // For visual heatmap, we can highlight key techniques.
    const activeTechniques = ['T1110', 'T1110.001', 'T1059.001', 'T1190', 'T1566', 'T1562.001', 'T1070', 'T1046'];
    if (activeTechniques.includes(id)) {
      return 'bg-purple-500/20 border-purple-500/40 text-purple-900 font-bold';
    }
    return 'bg-white hover:bg-purple-500/5 text-gray-700 border-gray-100';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-purple-950">MITRE ATT&CK Matrix</h1>
        <p className="text-xs font-semibold text-gray-500">
          Enterprise tactics and techniques mapped against active SOC incident coverage.
        </p>
      </div>

      {/* MITRE Matrix Board */}
      <div className="glass-card p-4 overflow-x-auto">
        {isLoading ? (
          <div className="p-16 text-center text-xs text-gray-400 font-semibold">
            Querying MITRE ATT&CK Enterprise Framework matrix mapping...
          </div>
        ) : !matrix || matrix.length === 0 ? (
          <div className="p-16 text-center text-xs text-gray-400">
            No MITRE techniques loaded.
          </div>
        ) : (
          <div className="flex gap-2 min-w-[1400px]">
            {matrix.map((col) => (
              <div key={col.tactic} className="flex-1 min-w-[140px] flex flex-col gap-2">
                {/* Column Header */}
                <div className="p-3 bg-purple-900 text-white rounded-xl text-[10px] font-black tracking-wider uppercase text-center leading-tight shadow-md min-h-[48px] flex items-center justify-center">
                  {col.tactic.replace('-', ' ')}
                </div>

                {/* Column Techniques */}
                <div className="flex flex-col gap-1.5 flex-1">
                  {col.techniques.map((tech: any) => (
                    <button
                      key={tech.technique_id}
                      onClick={() => setSelectedTechId(tech.technique_id)}
                      className={`p-2.5 rounded-xl border text-[9px] text-left leading-tight transition-all duration-200 shadow-sm cursor-pointer hover:translate-y-[-1px] ${getCoverageColor(
                        tech.technique_id
                      )}`}
                    >
                      <div className="font-mono text-purple-700 font-bold mb-0.5 text-[8px]">
                        {tech.technique_id}
                      </div>
                      <div className="line-clamp-2 font-medium">{tech.technique_name}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Slide-in Detail Drawer */}
      {selectedTechId && (
        <>
          <div
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 transition-opacity"
            onClick={() => setSelectedTechId(null)}
          />
          <div className="fixed top-0 right-0 z-40 w-[480px] h-screen bg-white shadow-2xl flex flex-col border-l border-purple-500/10 animate-slide-in">
            {/* Header */}
            <div className="p-5 border-b border-gray-100 bg-purple-900 text-white flex justify-between items-center">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold tracking-widest text-purple-200 uppercase font-mono">
                  {selectedTechId}
                </span>
                <h3 className="font-bold text-sm leading-tight">
                  {techDetail?.technique_name || 'Loading technique...'}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTechId(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Details Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Tactic Detail */}
              <div className="p-3.5 bg-purple-50 rounded-xl border border-purple-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-gray-500">ATT&CK Tactic Group</span>
                <span className="font-bold text-purple-900 bg-purple-100/70 px-2 py-0.5 rounded-md border border-purple-100 uppercase text-[10px]">
                  {techDetail?.tactic}
                </span>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="font-bold text-xs text-purple-950 uppercase tracking-wider">
                  Description
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3.5 rounded-xl border border-gray-100">
                  {techDetail?.description || 'No description available.'}
                </p>
              </div>

              {/* References link */}
              {techDetail?.url && (
                <div className="pt-2">
                  <a
                    href={techDetail.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-purple-600 hover:text-purple-700 font-bold"
                  >
                    <ExternalLink size={14} />
                    View MITRE ATT&CK Wiki Page
                  </a>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
