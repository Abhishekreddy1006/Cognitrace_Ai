import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft, Database, RefreshCw, Loader2, Save, AlertTriangle,
  CheckCircle2, Sliders, Info, RotateCcw, Smartphone, ShieldCheck
} from 'lucide-react';

const FIELD_META = {
  temporal_decay_lambda: {
    label: 'Temporal Decay Lambda (λ)',
    desc: 'Exponential decay factor per hour: exp(−λ · Δt_hours). Higher values prioritize recent student video interactions.',
    min: 0.001, max: 0.5, step: 0.001, unit: '/hr', formula: 'exp(−λ · Δt)'
  },
  low_mastery_threshold: {
    label: 'Low Mastery Threshold',
    desc: 'Mastery score below which LearnAI assigns Easy/Medium foundational remediation questions.',
    min: 0.1, max: 0.6, step: 0.01, unit: 'score', formula: 'mastery < threshold → Easy/Medium'
  },
  high_mastery_threshold: {
    label: 'High Mastery Threshold',
    desc: 'Mastery score above which LearnAI advances the student to Hard/Challenge questions.',
    min: 0.5, max: 0.95, step: 0.01, unit: 'score', formula: 'mastery ≥ threshold → Hard'
  },
  alpha_behavioral: {
    label: 'Alpha (α) — Behavioral Telemetry Weight',
    desc: 'Weight assigned to normalized interaction evidence score in the 6-feature priority vector.',
    min: 0.0, max: 1.0, step: 0.01, unit: 'weight', formula: 'Priority = α·beh + β·gap + γ·ml'
  },
  beta_knowledge_gap: {
    label: 'Beta (β) — Knowledge Gap Weight',
    desc: 'Weight assigned to knowledge gap (1 − mastery_score) in combined priority inference.',
    min: 0.0, max: 1.0, step: 0.01, unit: 'weight', formula: 'Priority = α·beh + β·gap + γ·ml'
  },
  gamma_ml_priority: {
    label: 'Gamma (γ) — ML Priority Weight',
    desc: 'Weight assigned to the pre-trained Classifier (Ensemble Random Forest / Calibrated LR).',
    min: 0.0, max: 1.0, step: 0.01, unit: 'weight', formula: 'Priority = α·beh + β·gap + γ·ml'
  },
};

const WEIGHT_META = {
  study_pause: { label: 'Study Pause (s)', desc: 'Intentional cognitive pause — highest struggle signal (weight 1.00)' },
  replay: { label: 'Replay (r)', desc: 'Rewatching video segment — strong retention difficulty (weight 0.90)' },
  backward_seek: { label: 'Backward Seek (b)', desc: 'Rewinding to review — moderate struggle signal (weight 0.80)' },
  normal_pause: { label: 'Normal Pause', desc: 'Generic break — moderate baseline signal (weight 0.40)' },
  other_work_pause: { label: 'Other Work Pause (o)', desc: 'Attention drift / distraction — low struggle weight (weight 0.10)' },
  forward_seek: { label: 'Forward Seek (f)', desc: 'Skipping content — low signal / prior knowledge (weight 0.10)' },
  speed_decrease: { label: 'Speed Decrease', desc: 'Slowing playback to absorb lecture — high signal (weight 0.70)' },
  speed_increase: { label: 'Speed Increase (v)', desc: 'Speeding up lecture — low struggle signal (weight 0.20)' },
};

function RangeInput({ fieldKey, value, meta, onChange }) {
  return (
    <div className="p-4 bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl space-y-2 shadow-xs">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-[#0F0F0F]">{meta.label}</label>
        <span className="text-sm font-black text-[#B71C1C] font-mono">{value.toFixed(3)}</span>
      </div>
      <p className="text-[11px] text-[#606060] leading-relaxed">{meta.desc}</p>
      <input
        type="range"
        min={meta.min} max={meta.max} step={meta.step}
        value={value}
        onChange={e => onChange(fieldKey, parseFloat(e.target.value))}
        className="w-full accent-[#B71C1C] cursor-pointer"
      />
      <div className="flex justify-between text-[10px] text-[#909090]">
        <span>{meta.min}</span>
        <span className="text-[10px] font-mono text-[#606060] bg-[#F9F9F9] px-1.5 py-0.5 rounded border border-[#E5E5E5]">{meta.formula}</span>
        <span>{meta.max}</span>
      </div>
    </div>
  );
}

export default function AdminSystemConfig() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [config, setConfig] = useState(null);
  const [localConfig, setLocalConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusType, setStatusType] = useState('success');

  const loadConfig = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/v1/research/config', { headers: { Authorization: `Bearer ${token}` } });
      if (r.ok) {
        const data = await r.json();
        setConfig(data);
        setLocalConfig(JSON.parse(JSON.stringify(data)));
      }
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
    setDirty(false);
  };

  useEffect(() => { loadConfig(); }, [token]);

  const updateScalar = (key, val) => {
    setLocalConfig(prev => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const updateWeight = (key, val) => {
    setLocalConfig(prev => ({
      ...prev,
      interaction_weights: { ...prev.interaction_weights, [key]: val }
    }));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    setStatusMsg('');
    try {
      const payload = {
        temporal_decay_lambda: localConfig.temporal_decay_lambda,
        interaction_weights: localConfig.interaction_weights,
      };
      const r = await fetch('/api/v1/research/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload)
      });
      if (r.ok) {
        setStatusMsg('✓ LearnAI Configuration saved successfully');
        setStatusType('success');
        setConfig(localConfig);
        setDirty(false);
      } else {
        const err = await r.json();
        setStatusMsg(err.detail || 'Save failed');
        setStatusType('error');
      }
    } catch {
      setStatusMsg('Network error.');
      setStatusType('error');
    }
    setSaving(false);
  };

  const reset = () => {
    setLocalConfig(JSON.parse(JSON.stringify(config)));
    setDirty(false);
    setStatusMsg('Changes discarded');
    setStatusType('success');
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9]">
      <Loader2 className="w-8 h-8 animate-spin text-[#B71C1C]" />
    </div>
  );

  const alphaSum = localConfig
    ? (localConfig.alpha_behavioral + localConfig.beta_knowledge_gap + localConfig.gamma_ml_priority).toFixed(2)
    : '1.00';
  const sumOk = Math.abs(parseFloat(alphaSum) - 1.0) < 0.02;

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0F0F0F]">
      {/* Header */}
      <header className="bg-[#FFFFFF] border-b border-[#E5E5E5] sticky top-0 z-50 h-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/admin/dashboard')} className="p-1.5 hover:bg-[#F2F2F2] rounded-lg">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <Database className="w-4 h-4 text-[#00695C]" />
            <span className="font-semibold text-sm">LearnAI System Configuration</span>
            {dirty && <span className="text-[10px] font-bold bg-[#FFF3E0] text-[#E65100] border border-[#FFCC80] px-2 py-0.5 rounded-full">Unsaved Changes</span>}
          </div>
          <div className="flex items-center gap-2">
            {statusMsg && (
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusType === 'success' ? 'bg-[#DCFCE7] text-[#065F46]' : 'bg-[#FFEBEE] text-[#B71C1C]'}`}>
                {statusMsg}
              </span>
            )}
            {dirty && (
              <button onClick={reset} className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 border border-[#E5E5E5] rounded-lg hover:bg-[#F2F2F2]">
                <RotateCcw className="w-3.5 h-3.5" /> Discard
              </button>
            )}
            <button onClick={save} disabled={saving || !dirty} className="flex items-center gap-1.5 text-xs font-semibold px-4 py-1.5 bg-[#0F0F0F] text-white rounded-lg hover:bg-[#333] disabled:bg-[#E5E5E5] disabled:text-[#909090] transition-colors cursor-pointer">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Info Banner */}
        <div className="bg-[#E0F2F1] border border-[#80CBC4] rounded-xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#00695C] shrink-0 mt-0.5" />
          <p className="text-xs text-[#004D40] leading-relaxed">
            Configure the mathematical hyperparameters of the <strong>LearnAI interaction-to-concept pipeline</strong>. Changes calibrate real-time student evidence weights ($w_j$), temporal decay factors ($\lambda$), and combined priority weights ($\alpha, \beta, \gamma$).
          </p>
        </div>

        {localConfig && (
          <>
            {/* Priority Formula Configuration */}
            <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#00695C]" /> LearnAI Priority Formula Weights
              </h3>
              <div className="bg-[#F9F9F9] border border-[#E5E5E5] rounded-lg p-3 font-mono text-sm text-center mb-4">
                Priority = <span className="text-[#B71C1C] font-bold">{localConfig.alpha_behavioral.toFixed(2)}α</span> · behavioral + <span className="text-[#1565C0] font-bold">{localConfig.beta_knowledge_gap.toFixed(2)}β</span> · gap + <span className="text-[#1B5E20] font-bold">{localConfig.gamma_ml_priority.toFixed(2)}γ</span> · ml
              </div>
              <div className={`text-xs font-semibold text-center mb-4 ${sumOk ? 'text-[#065F46]' : 'text-[#B71C1C]'}`}>
                {sumOk ? (
                  <span className="flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Normalization Valid: α + β + γ = {alphaSum}
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Normalization Warning: α + β + γ = {alphaSum} (Recommended: 1.00)
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['alpha_behavioral', 'beta_knowledge_gap', 'gamma_ml_priority'].map(key => (
                  <RangeInput key={key} fieldKey={key} value={localConfig[key]} meta={FIELD_META[key]} onChange={updateScalar} />
                ))}
              </div>
            </div>

            {/* Temporal Decay & Mastery Cutoffs */}
            <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
              <h3 className="font-bold text-sm mb-4 flex items-center gap-2">
                <Database className="w-4 h-4 text-[#00695C]" /> Temporal Decay &amp; Adaptive Mastery Boundaries
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['temporal_decay_lambda', 'low_mastery_threshold', 'high_mastery_threshold'].map(key => (
                  <RangeInput key={key} fieldKey={key} value={localConfig[key]} meta={FIELD_META[key]} onChange={updateScalar} />
                ))}
              </div>
              <div className="mt-4 p-3.5 bg-[#F9F9F9] border border-[#E5E5E5] rounded-lg">
                <p className="text-[11px] font-semibold text-[#606060] mb-2">Mastery Transition Zones</p>
                <div className="relative h-6 rounded-full overflow-hidden flex">
                  <div className="flex items-center justify-center text-[10px] font-bold text-white" style={{ width: `${localConfig.low_mastery_threshold * 100}%`, background: '#B71C1C' }}>
                    Remediation / Easy (0 - {localConfig.low_mastery_threshold.toFixed(2)})
                  </div>
                  <div className="flex items-center justify-center text-[10px] font-bold text-white" style={{ width: `${(localConfig.high_mastery_threshold - localConfig.low_mastery_threshold) * 100}%`, background: '#E65100' }}>
                    Reinforce / Medium
                  </div>
                  <div className="flex items-center justify-center text-[10px] font-bold text-white flex-1" style={{ background: '#1B5E20' }}>
                    Mastered / Hard ({localConfig.high_mastery_threshold.toFixed(2)} - 1.0)
                  </div>
                </div>
              </div>
            </div>

            {/* Interaction Evidence Weights */}
            <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
              <h3 className="font-bold text-sm mb-1 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#00695C]" /> Interaction Telemetry Evidence Weights (w_j)
              </h3>
              <p className="text-xs text-[#606060] mb-4">
                Calibrates the 6-feature input vector [b, r, s, o, f, v] mapped to lecture concepts.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(localConfig.interaction_weights || {}).map(([key, val]) => {
                  const meta = WEIGHT_META[key] ?? { label: key, desc: '' };
                  return (
                    <div key={key} className="p-4 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold text-[#0F0F0F]">{meta.label}</p>
                          <p className="text-[11px] text-[#606060]">{meta.desc}</p>
                        </div>
                        <span className="text-lg font-black text-[#B71C1C] font-mono ml-3">{val.toFixed(2)}</span>
                      </div>
                      <input
                        type="range" min={0} max={1} step={0.05}
                        value={val}
                        onChange={e => updateWeight(key, parseFloat(e.target.value))}
                        className="w-full accent-[#B71C1C] cursor-pointer"
                      />
                      <div className="bg-[#E5E5E5] h-2 rounded-full overflow-hidden">
                        <div className="h-2 rounded-full bg-[#B71C1C] transition-all" style={{ width: `${val * 100}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Focus Monitoring Calibration Summary */}
            <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
              <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#00695C]" /> LearnAI Client-Side Focus &amp; Phone Detector Settings
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-4 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl">
                  <p className="font-bold text-[#0F0F0F]">Head Pitch Deviation Gate</p>
                  <p className="text-2xl font-black text-[#B71C1C] my-1 font-mono">14.0°</p>
                  <p className="text-[10px] text-[#606060]">Approximate downward pitch threshold relative to personal baseline before tracking attention drift.</p>
                </div>
                <div className="p-4 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl">
                  <p className="font-bold text-[#0F0F0F]">Phone Detector F1-Score</p>
                  <p className="text-2xl font-black text-[#1565C0] my-1 font-mono">86.7%</p>
                  <p className="text-[10px] text-[#606060]">88.4% precision and 85.0% recall on client-side camera inference with sustained-event gating.</p>
                </div>
                <div className="p-4 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl">
                  <p className="font-bold text-[#0F0F0F]">False Alert Rate</p>
                  <p className="text-2xl font-black text-[#1B5E20] my-1 font-mono">1.2 / hr</p>
                  <p className="text-[10px] text-[#606060]">Brief-glance and occlusion grace periods prevent excessive pauses or intrusive spoken alerts.</p>
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
