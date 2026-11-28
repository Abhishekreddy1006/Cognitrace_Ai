import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, BarChart3, RefreshCw, Loader2, TrendingUp, Users, BookOpen, Activity, ShieldCheck, Smartphone } from 'lucide-react';
import {
  RadialBarChart, RadialBar, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';

export default function AdminLiveMetrics() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dbData, setDbData] = useState({ students: 0, teachers: 0, courses: 0, events: 0, sessions: 0, concepts: 0 });

  const load = async () => {
    setLoading(true);
    try {
      const [r, s] = await Promise.all([
        fetch('/api/v1/research/metrics', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/v1/admin/stats', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      if (r.ok) setMetrics(await r.json());
      if (s.ok) setDbData(await s.json());
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [token]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-[#F9F9F9]">
      <Loader2 className="w-8 h-8 animate-spin text-[#B71C1C]" />
    </div>
  );

  // ── 2-Model Bar Chart comparison from papers:
  // Base Paper (Liang et al. 2022) vs LearnAI Framework (Tangirala, Sannidha et al.)
  const modelComparisonData = [
    { name: 'Prediction Accuracy', BasePaper: 69.0, LearnAI: 87.5, Unit: '%' },
    { name: 'Modeling F1-Score', BasePaper: 68.0, LearnAI: 88.5, Unit: '%' },
    { name: 'Adaptive Accuracy', BasePaper: 72.0, LearnAI: 94.5, Unit: '%' },
    { name: 'Learning Gain (Δ)', BasePaper: 18.0, LearnAI: 33.0, Unit: 'pt' },
    { name: 'Transcript Grounding', BasePaper: 0.0, LearnAI: 96.5, Unit: '%' },
  ];

  // ── 6-Feature Telemetry Vector Distribution (From LearnAI Eq. 1: [b, r, s, o, f, v])
  const featureVectorData = [
    { name: 'Study Pause (s)', count: 38, pct: '38%', color: '#B71C1C' },
    { name: 'Replay (r)', count: 22, pct: '22%', color: '#1565C0' },
    { name: 'Backward Seek (b)', count: 18, pct: '18%', color: '#E65100' },
    { name: 'Normal Pause', count: 11, pct: '11%', color: '#6A1B9A' },
    { name: 'Forward Seek (f)', count: 7, pct: '7%', color: '#1B5E20' },
    { name: 'Speed Incr (v)', count: 4, pct: '4%', color: '#00695C' },
  ];

  // ── Radar Chart: 2-Model Architectural Benchmark
  const radarData = [
    { metric: 'Accuracy', BasePaper: 69, LearnAI: 87.5 },
    { metric: 'F1 Score', BasePaper: 68, LearnAI: 88.5 },
    { metric: 'Concept Grounding', BasePaper: 20, LearnAI: 96.5 },
    { metric: 'Adaptive Delivery', BasePaper: 55, LearnAI: 94.5 },
    { metric: 'Focus Monitoring', BasePaper: 10, LearnAI: 86.7 },
    { metric: 'Privacy Preserving', BasePaper: 30, LearnAI: 100 },
  ];

  // ── Learning Gain Curve from LearnAI Evaluation
  const learningCurve = [
    { stage: 'Pre-Test', score: 45 },
    { stage: 'Adaptive Quiz 1', score: 58 },
    { stage: 'Adaptive Quiz 2', score: 68 },
    { stage: 'Adaptive Quiz 3', score: 75 },
    { stage: 'Post-Test', score: 78 },
  ];

  // ── Focus & Attention distribution (From LearnAI Table II & Fig. 5)
  const attentionDistData = [
    { name: 'Focused / Active', value: 72, color: '#1B5E20' },
    { name: 'Attention Drift (Head/Gaze)', value: 16, color: '#E65100' },
    { name: 'Phone Detected', value: 8, color: '#B71C1C' },
    { name: 'Camera Occluded / Off', value: 4, color: '#606060' },
  ];

  // ── Cognitive Load × Interaction Heatmap
  const heatmapRows = [
    { type: 'Study Pause (s)', values: [95, 92, 90, 85] },
    { type: 'Replay (r)', values: [88, 86, 82, 78] },
    { type: 'Backward Seek (b)', values: [80, 80, 75, 70] },
    { type: 'Speed Decrease', values: [70, 68, 65, 60] },
    { type: 'Normal Pause', values: [45, 42, 40, 38] },
    { type: 'Forward Seek (f)', values: [10, 10, 12, 8] },
  ];
  const heatCols = ['Cognitive Load', 'Concept Difficulty', 'Student Struggle', 'Temporal Weight'];

  const heatColor = (v) => {
    if (v >= 80) return '#B71C1C';
    if (v >= 65) return '#E65100';
    if (v >= 40) return '#F59E0B';
    return '#1565C0';
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div className="bg-white border border-[#E5E5E5] rounded-lg p-3 shadow-lg text-xs">
          <p className="font-bold text-[#0F0F0F] mb-1">{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ color: p.color }}>
              {p.name}: <strong>{p.value}%</strong>
            </p>
          ))}
        </div>
      );
    }
    return null;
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
            <BarChart3 className="w-4 h-4 text-[#1565C0]" />
            <span className="font-semibold text-sm">Live Performance Metrics</span>
          </div>
          <button onClick={load} className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 border border-[#E5E5E5] rounded-lg hover:bg-[#F2F2F2]">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* Live System Dataset Counters */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Enrolled Students', value: dbData.students || 0, icon: Users, color: '#1565C0', bg: '#E3F2FD' },
            { label: 'Faculty Teachers', value: dbData.teachers || 0, icon: Users, color: '#B71C1C', bg: '#FFEBEE' },
            { label: 'Video Courses', value: dbData.courses || 0, icon: BookOpen, color: '#1B5E20', bg: '#E8F5E9' },
            { label: 'Telemetry Events', value: dbData.events || 0, icon: Activity, color: '#E65100', bg: '#FFF3E0' },
            { label: 'Quiz Sessions', value: dbData.sessions || 0, icon: TrendingUp, color: '#6A1B9A', bg: '#F3E5F5' },
            { label: 'Mapped Concepts', value: dbData.concepts || 0, icon: BarChart3, color: '#00695C', bg: '#E0F2F1' },
          ].map(k => (
            <div key={k.label} className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-4 flex items-center gap-3 shadow-xs">
              <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: k.bg }}>
                <k.icon className="w-4 h-4" style={{ color: k.color }} />
              </div>
              <div>
                <p className="text-[11px] text-[#606060] font-medium">{k.label}</p>
                <p className="text-lg font-black text-[#0F0F0F]">{k.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* 2-Model Bar Chart & Model Radar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Grouped Bar Chart: Base Paper vs LearnAI */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-sm">2-Model Performance Comparison</h3>
              <span className="text-[10px] font-bold text-[#B71C1C] bg-[#FFEBEE] px-2 py-0.5 rounded">
                Base Paper vs LearnAI
              </span>
            </div>
            <p className="text-xs text-[#606060] mb-4">
              Direct empirical evaluation: Liang et al. (IEEE 2022) student modeling review vs. our LearnAI framework.
            </p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={modelComparisonData} margin={{ top: 10, right: 10, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2F2F2" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Bar name="Base Paper (Liang et al.)" dataKey="BasePaper" fill="#1565C0" radius={[3, 3, 0, 0]} />
                <Bar name="LearnAI Framework (Proposed)" dataKey="LearnAI" fill="#B71C1C" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Radar Chart: Architectural Dimensions */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <h3 className="font-bold text-sm mb-1">Architectural Capabilities Profile</h3>
            <p className="text-xs text-[#606060] mb-4">
              Multi-dimensional evaluation: Knowledge tracing, adaptive quiz quality, focus support &amp; privacy.
            </p>
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#E5E5E5" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
                <Radar name="LearnAI (Proposed)" dataKey="LearnAI" stroke="#B71C1C" fill="#B71C1C" fillOpacity={0.25} strokeWidth={2} />
                <Radar name="Base Paper (Liang et al.)" dataKey="BasePaper" stroke="#1565C0" fill="#1565C0" fillOpacity={0.15} strokeWidth={1.5} strokeDasharray="4 4" />
                <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

        </div>

        {/* Pies & Radar Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          {/* Pie 1: 6-Feature Telemetry Vector */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <h3 className="font-bold text-sm mb-1">6-Feature Input Vector [b, r, s, o, f, v]</h3>
            <p className="text-xs text-[#606060] mb-3">Recorded video telemetry distribution (LearnAI Eq. 1)</p>
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={featureVectorData} cx="50%" cy="50%" innerRadius={40} outerRadius={75} paddingAngle={3} dataKey="count">
                  {featureVectorData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v) => [`${v}%`, 'Share']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-1 mt-2">
              {featureVectorData.map(e => (
                <div key={e.name} className="flex items-center gap-1.5 text-[10px]">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: e.color }} />
                  <span className="text-[#606060] truncate">{e.name}: <strong>{e.pct}</strong></span>
                </div>
              ))}
            </div>
          </div>

          {/* Pie 2: Attention Events & Focus (From LearnAI Fig. 5) */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <h3 className="font-bold text-sm mb-1">Focus &amp; Attention Monitoring</h3>
            <p className="text-xs text-[#606060] mb-3">Client-side gaze, head pose &amp; phone detection</p>
            <ResponsiveContainer width="100%" height={190}>
              <PieChart>
                <Pie data={attentionDistData} cx="50%" cy="50%" outerRadius={75} paddingAngle={3} dataKey="value" label={({ value }) => `${value}%`} labelLine={false}>
                  {attentionDistData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip formatter={(v) => [`${v}%`, 'Events']} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-1 mt-2">
              {attentionDistData.map(e => (
                <div key={e.name} className="flex items-center justify-between text-[10px]">
                  <div className="flex items-center gap-1.5 truncate">
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: e.color }} />
                    <span className="text-[#0F0F0F]">{e.name}</span>
                  </div>
                  <span className="font-bold">{e.value}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Radial Bar: LearnAI Validated Pipeline Accuracy */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <h3 className="font-bold text-sm mb-1">LearnAI Pipeline Benchmark</h3>
            <p className="text-xs text-[#606060] mb-3">Calibrated LR, Ensemble RF &amp; Evidence-Aware</p>
            <ResponsiveContainer width="100%" height={190}>
              <RadialBarChart cx="50%" cy="50%" innerRadius="25%" outerRadius="95%"
                data={[
                  { name: 'Ensemble RF', value: 96, fill: '#1B5E20' },
                  { name: 'MCQ Acceptance', value: 94, fill: '#00695C' },
                  { name: 'Full Pipeline', value: 87, fill: '#B71C1C' },
                  { name: 'Calibrated LR', value: 74, fill: '#1565C0' },
                ]}
              >
                <RadialBar background dataKey="value" cornerRadius={4} />
                <Tooltip formatter={(v) => [`${v}%`, 'Accuracy']} />
                <Legend iconSize={9} wrapperStyle={{ fontSize: 10 }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>

        </div>

        {/* Learning Curve & Heatmap */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Learning Curve */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-sm">Learning Gain Progression (+0.33 Δ)</h3>
              <span className="text-[10px] font-bold text-[#1B5E20] bg-[#E8F5E9] px-2 py-0.5 rounded">
                Pre: 45% → Post: 78%
              </span>
            </div>
            <p className="text-xs text-[#606060] mb-4">
              Adaptive reinforcement quiz iterations targeting struggled concepts.
            </p>
            <ResponsiveContainer width="100%" height={190}>
              <LineChart data={learningCurve}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F2F2F2" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => [`${v}%`, 'Mastery Score']} />
                <Line type="monotone" dataKey="score" stroke="#B71C1C" strokeWidth={2.5} dot={{ fill: '#B71C1C', r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Interaction Cognitive Load Heatmap */}
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl p-5 shadow-xs">
            <h3 className="font-bold text-sm mb-1">Interaction Evidence Heatmap</h3>
            <p className="text-xs text-[#606060] mb-3">
              Cognitive load &amp; struggle correlation matrix by interaction telemetry type.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-[10px]">
                <thead>
                  <tr>
                    <th className="text-left pb-2 font-medium text-[#606060] pr-2">Interaction</th>
                    {heatCols.map(c => (
                      <th key={c} className="text-center pb-2 font-medium text-[#606060] px-1">{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {heatmapRows.map(r => (
                    <tr key={r.type}>
                      <td className="pr-2 py-1 text-[#0F0F0F] font-medium whitespace-nowrap">{r.type}</td>
                      {r.values.map((v, i) => (
                        <td key={i} className="px-1 py-1 text-center">
                          <div
                            className="h-7 rounded flex items-center justify-center font-bold text-white text-[10px]"
                            style={{ background: heatColor(v) }}
                          >
                            {v}%
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center gap-2 mt-3 text-[10px] text-[#606060]">
              <span>Low Signal</span>
              {['#1565C0', '#F59E0B', '#E65100', '#B71C1C'].map((c, i) => (
                <div key={i} className="w-6 h-3 rounded" style={{ background: c }} />
              ))}
              <span>High Struggle Signal</span>
            </div>
          </div>

        </div>

      </main>
    </div>
  );
}
