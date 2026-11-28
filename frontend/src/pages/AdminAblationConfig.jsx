import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft, Layers, CheckCircle2, XCircle, RefreshCw, Loader2,
  ToggleLeft, ToggleRight, Info, Zap, BrainCircuit, Shield
} from 'lucide-react';

const PRESETS = [
  {
    key: 'BASE_PAPER',
    label: 'Model 1: Base Paper (Liang et al., 2022)',
    sublabel: 'Student Modeling in AIS Baseline',
    desc: 'Unweighted count-based overlay and traditional BKT knowledge tracing. No differential interaction weights, no temporal decay, static quiz questions.',
    tags: ['Traditional Overlay / BKT', 'No Evidence Weights', 'No Temporal Decay', 'Static Allocation'],
    color: '#1565C0',
    bg: '#E3F2FD',
    border: '#90CAF9',
    flags: { evidence_weighting: false, temporal_decay: false, closed_loop_adaptation: false, question_validation: false }
  },
  {
    key: 'LEARN_AI',
    label: 'Model 2: LearnAI Framework (Proposed)',
    sublabel: 'Interaction-Aware & Adaptive (Our Platform)',
    desc: 'Our full proposed architecture: Interaction-to-concept reliability weighting, exponential decay, real-time closed-loop adaptive quiz generation, and question validation.',
    tags: ['Evidence Weighting ✓', 'Temporal Decay ✓', 'Closed-Loop Adaptive ✓', 'Question Validation ✓', 'Focus Gate ✓'],
    color: '#B71C1C',
    bg: '#FFEBEE',
    border: '#EF9A9A',
    flags: { evidence_weighting: true, temporal_decay: true, closed_loop_adaptation: true, question_validation: true }
  },
  {
    key: 'ABLATION_A',
    label: 'Ablation A: LearnAI without Interaction Weights',
    sublabel: 'Count-Only ML Fallback',
    desc: 'Closed-loop adaptation and validation active, but interaction telemetry is unweighted.',
    tags: ['No Evidence Weights', 'No Temporal Decay', 'Closed-Loop ✓'],
    color: '#6A1B9A',
    bg: '#F3E5F5',
    border: '#CE93D8',
    flags: { evidence_weighting: false, temporal_decay: false, closed_loop_adaptation: true, question_validation: true }
  },
  {
    key: 'ABLATION_B',
    label: 'Ablation B: LearnAI without Temporal Decay',
    sublabel: 'Evidence Weights Only',
    desc: 'Evidence weights active across pauses and replays, but interactions do not decay over time.',
    tags: ['Evidence Weights ✓', 'No Decay', 'Static Allocation'],
    color: '#E65100',
    bg: '#FFF3E0',
    border: '#FFCC80',
    flags: { evidence_weighting: true, temporal_decay: false, closed_loop_adaptation: false, question_validation: true }
  }
];

function FlagBadge({ active, label }) {
  return (
    <div className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium ${active
      ? 'bg-[#DCFCE7] border-[#86EFAC] text-[#065F46]'
      : 'bg-[#F9F9F9] border-[#E5E5E5] text-[#909090] line-through'}`}>
      {active ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
      {label}
    </div>
  );
}

export default function AdminAblationConfig() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [activePreset, setActivePreset] = useState('LEARN_AI');
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusType, setStatusType] = useState('success');

  const loadConfig = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/v1/research/config', { headers: { Authorization: `Bearer ${token}` } });
      if (r.ok) setConfig(await r.json());
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadConfig(); }, [token]);

  const applyPreset = async (presetKey) => {
    setApplying(true);
    setStatusMsg('');
    const backendPreset = presetKey === 'BASE_PAPER' ? 'EXPERIMENT_A'
      : presetKey === 'LEARN_AI' ? 'EXPERIMENT_C'
      : presetKey;
    try {
      const r = await fetch('/api/v1/research/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ preset: backendPreset })
      });
      if (r.ok) {
        setActivePreset(presetKey);
        setStatusMsg(`✓ Switched configuration to: ${presetKey === 'LEARN_AI' ? 'LearnAI Framework' : presetKey}`);
        setStatusType('success');
        await loadConfig();
      } else {
        setStatusMsg('Failed to apply configuration.');
        setStatusType('error');
      }
    } catch { setStatusMsg('Network error.'); setStatusType('error'); }
    setApplying(false);
  };

  const toggleFlag = async (flag, currentVal) => {
    setApplying(true);
    try {
      const r = await fetch('/api/v1/research/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ [flag]: !currentVal })
      });
      if (r.ok) { await loadConfig(); setStatusMsg(`✓ ${flag} toggled`); setStatusType('success'); }
    } catch { }
    setApplying(false);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0F0F0F]">
      {/* Header */}
      <header className="bg-[#FFFFFF] border-b border-[#E5E5E5] sticky top-0 z-50 h-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/admin/dashboard')} className="p-1.5 hover:bg-[#F2F2F2] rounded-lg">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Layers className="w-4 h-4 text-[#6A1B9A]" />
            <span className="font-semibold text-sm">Ablation Study Configuration</span>
          </div>
          <div className="flex items-center gap-2">
            {statusMsg && (
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusType === 'success' ? 'bg-[#DCFCE7] text-[#065F46]' : 'bg-[#FFEBEE] text-[#B71C1C]'}`}>
                {statusMsg}
              </span>
            )}
            <button onClick={loadConfig} disabled={loading} className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 border border-[#E5E5E5] rounded-lg hover:bg-[#F2F2F2]">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Info Banner */}
        <div className="bg-[#EDE7F6] border border-[#CE93D8] rounded-xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#6A1B9A] shrink-0 mt-0.5" />
          <div className="text-xs text-[#4A148C] space-y-1">
            <p className="font-semibold">2-Model Core + Ablation Controls</p>
            <p>Our platform directly evaluates against the foundational student modeling literature (Liang et al., 2022). Switch between <strong>Model 1: Base Paper</strong> and <strong>Model 2: LearnAI (Our Framework)</strong>, or run component-wise ablation variants.</p>
          </div>
        </div>

        {/* Current State */}
        {!loading && config && (
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#6A1B9A]" /> Current Active Pipeline Flags
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <FlagBadge active={config.evidence_weighting} label="Interaction Weighting" />
              <FlagBadge active={config.temporal_decay} label="Temporal Decay" />
              <FlagBadge active={config.closed_loop_adaptation} label="Closed-Loop Adaptive" />
              <FlagBadge active={config.question_validation} label="MCQ Quality Validation" />
            </div>

            {/* Manual toggles */}
            <div className="border-t border-[#E5E5E5] pt-4">
              <p className="text-xs text-[#606060] font-semibold mb-3">Individual Component Toggles</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { key: 'evidence_weighting', label: 'Interaction Evidence Weighting', desc: 'Differentiates cognitive pause/replay from forward skip' },
                  { key: 'temporal_decay', label: 'Temporal Decay (λ)', desc: 'Applies exp(−λ·Δt) weighting to recent interactions' },
                  { key: 'closed_loop_adaptation', label: 'Closed-Loop Adaptive Assessment', desc: 'Recalculates mastery dynamically upon answer submission' },
                  { key: 'question_validation', label: 'Multi-Dimensional Question Validation', desc: 'Checks structural constraints and transcript grounding' },
                ].map(f => (
                  <button
                    key={f.key}
                    onClick={() => toggleFlag(f.key, config[f.key])}
                    disabled={applying}
                    className="flex items-center justify-between p-3.5 rounded-lg border border-[#E5E5E5] hover:bg-[#F9F9F9] transition-colors text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#0F0F0F]">{f.label}</p>
                      <p className="text-[11px] text-[#606060] mt-0.5">{f.desc}</p>
                    </div>
                    {config[f.key]
                      ? <ToggleRight className="w-6 h-6 text-[#065F46] shrink-0" />
                      : <ToggleLeft className="w-6 h-6 text-[#909090] shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Primary 2-Model Selection + Ablations */}
        <div>
          <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#6A1B9A]" /> Model Selection &amp; Ablation Presets
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PRESETS.map(p => (
              <button
                key={p.key}
                onClick={() => applyPreset(p.key)}
                disabled={applying}
                className="text-left p-5 rounded-xl border-2 transition-all hover:shadow-md cursor-pointer"
                style={{
                  borderColor: activePreset === p.key ? p.color : '#E5E5E5',
                  background: activePreset === p.key ? p.bg : '#FFFFFF'
                }}
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <span className="text-xs font-black uppercase tracking-wide" style={{ color: p.color }}>{p.label}</span>
                    <p className="text-sm font-bold text-[#0F0F0F] mt-0.5">{p.sublabel}</p>
                  </div>
                  {activePreset === p.key && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: p.color }}>ACTIVE</span>
                  )}
                </div>
                <p className="text-[11px] text-[#606060] mb-3 leading-relaxed">{p.desc}</p>
                <div className="flex flex-wrap gap-1">
                  {p.tags.map(t => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded font-medium bg-white/80 border border-[#E5E5E5] text-[#0F0F0F]">
                      {t}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Comparison Table */}
        <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
          <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
            <BrainCircuit className="w-4 h-4 text-[#6A1B9A]" /> Comparative Ablation Architecture Matrix
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E5] text-[#606060]">
                  <th className="text-left pb-2 font-semibold">Architecture Model</th>
                  <th className="text-center pb-2 font-semibold">Interaction Weights</th>
                  <th className="text-center pb-2 font-semibold">Temporal Decay</th>
                  <th className="text-center pb-2 font-semibold">Closed-Loop</th>
                  <th className="text-center pb-2 font-semibold">Validation</th>
                  <th className="text-right pb-2 font-semibold">Expected Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F2F2]">
                {[
                  { name: 'Model 1: Base Paper (Liang et al., 2022)', ew: false, td: false, cl: false, qv: false, acc: '69.00%' },
                  { name: 'Ablation A: LearnAI (No Weights)', ew: false, td: false, cl: true, qv: true, acc: '74.07%' },
                  { name: 'Ablation B: LearnAI (No Decay)', ew: true, td: false, cl: false, qv: true, acc: '82.00%' },
                  { name: 'Model 2: LearnAI Framework (Full Proposed)', ew: true, td: true, cl: true, qv: true, acc: '87.50% (RF: 96.3%)', best: true },
                ].map(r => (
                  <tr key={r.name} className={r.best ? 'bg-[#FFF8F8]' : ''}>
                    <td className={`py-2.5 font-medium ${r.best ? 'text-[#B71C1C] font-bold' : 'text-[#0F0F0F]'}`}>{r.name}</td>
                    {[r.ew, r.td, r.cl, r.qv].map((v, i) => (
                      <td key={i} className="py-2.5 text-center">
                        {v ? <CheckCircle2 className="w-4 h-4 text-[#065F46] mx-auto" /> : <XCircle className="w-4 h-4 text-[#D4D4D4] mx-auto" />}
                      </td>
                    ))}
                    <td className={`py-2.5 text-right font-bold font-mono ${r.best ? 'text-[#B71C1C]' : 'text-[#0F0F0F]'}`}>{r.acc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </main>
    </div>
  );
}
