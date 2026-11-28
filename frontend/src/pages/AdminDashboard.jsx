import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  LogOut,
  Activity,
  BarChart3,
  Users,
  Database,
  ArrowRight,
  BrainCircuit,
  Layers,
  Sliders,
  CheckCircle2,
  BookOpen
} from 'lucide-react';

export default function AdminDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    courses: 0,
    events: 0,
    sessions: 0,
    concepts: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await fetch('/api/v1/admin/stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Failed to load admin stats:', err);
      }
    };
    if (token) fetchStats();
  }, [token]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF] text-[#0F0F0F]">
      {/* Top Navbar */}
      <header className="border-b border-[#E5E5E5] bg-[#FFFFFF] sticky top-0 z-50 h-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link to="/admin/dashboard" className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#0F0F0F] flex items-center justify-center shadow-xs">
                <span className="font-bold text-xs text-[#00C896]">LAI</span>
              </div>
              <span className="font-bold text-lg text-[#0F0F0F] tracking-tight hidden sm:inline">
                LearnAI Admin
              </span>
            </Link>
            <span className="text-xs font-semibold px-2.5 py-0.5 bg-[#F0FFF8] text-[#065F46] border border-[#BBEED0] rounded-full">
              Administrator
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleLogout}
              className="yt-btn-secondary text-xs py-1.5 px-3.5 font-semibold"
            >
              <LogOut className="w-3.5 h-3.5 text-[#606060]" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

        {/* Welcome Banner */}
        <section className="bg-[#F9F9F9] border border-[#E5E5E5] rounded-xl p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 bg-[#FFFFFF] border border-[#E5E5E5] text-[#0F0F0F] rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00C896]" /> Admin ID: {user?.identifier}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0F0F0F] tracking-tight">
                Welcome, {user?.name}
              </h1>
              <p className="text-xs text-[#606060]">
                Full management of research evidence telemetry, ablation experiments, live metrics &amp; system parameters.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-wrap">
              <Link
                to="/admin/research"
                className="yt-btn-primary text-xs py-2 px-3.5 font-semibold flex items-center gap-1.5"
              >
                <Activity className="w-4 h-4" />
                <span>Research Analytics</span>
              </Link>
            </div>
          </div>
        </section>

        {/* System Dataset Live Counts */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: 'Total Students', value: stats.students, icon: Users, color: '#1565C0', bg: '#E3F2FD' },
            { label: 'Registered Teachers', value: stats.teachers, icon: Users, color: '#B71C1C', bg: '#FFEBEE' },
            { label: 'Video Courses', value: stats.courses, icon: BookOpen, color: '#1B5E20', bg: '#E8F5E9' },
            { label: 'Telemetry Events', value: stats.events, icon: Activity, color: '#E65100', bg: '#FFF3E0' },
            { label: 'Adaptive Quizzes', value: stats.sessions, icon: BrainCircuit, color: '#6A1B9A', bg: '#F3E5F5' },
            { label: 'Extracted Concepts', value: stats.concepts, icon: BarChart3, color: '#00695C', bg: '#E0F2F1' },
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
        </section>

        {/* 4 Unique Admin Function Pages */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

          {/* Card 1: Research & Evidence-Aware Analytics */}
          <Link
            to="/admin/research"
            className="group yt-card p-5 rounded-xl flex flex-col justify-between space-y-3 block cursor-pointer bg-[#FFF8F8] border-[#FFCDD2] hover:border-[#B71C1C] transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-[#FFEBEE] flex items-center justify-center text-[#B71C1C]">
                <Activity className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#B71C1C] transition-transform group-hover:translate-x-0.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F0F0F] group-hover:text-[#B71C1C] transition-colors">
                Research &amp; Evidence
              </h2>
              <p className="text-xs text-[#606060] mt-1 leading-relaxed">
                Configure ablation experiments, evidence weights, temporal decay, and evaluate learning gains.
              </p>
            </div>
          </Link>

          {/* Card 2: Ablation Study Configuration */}
          <Link
            to="/admin/ablation"
            className="group yt-card p-5 rounded-xl flex flex-col justify-between space-y-3 block cursor-pointer bg-[#FAF5FF] border-[#E9D5FF] hover:border-[#6A1B9A] transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-[#F3E5F5] flex items-center justify-center text-[#6A1B9A]">
                <Layers className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#6A1B9A] transition-transform group-hover:translate-x-0.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F0F0F] group-hover:text-[#6A1B9A] transition-colors">
                Ablation Study Controls
              </h2>
              <p className="text-xs text-[#606060] mt-1 leading-relaxed">
                Toggle Experiment A/B/C/D presets, feature flags &amp; evaluate component-wise performance gains.
              </p>
            </div>
          </Link>

          {/* Card 3: Live Performance Metrics */}
          <Link
            to="/admin/metrics"
            className="group yt-card p-5 rounded-xl flex flex-col justify-between space-y-3 block cursor-pointer bg-[#F0FDF4] border-[#BBF7D0] hover:border-[#1565C0] transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-[#E3F2FD] flex items-center justify-center text-[#1565C0]">
                <BarChart3 className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#1565C0] transition-transform group-hover:translate-x-0.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F0F0F] group-hover:text-[#1565C0] transition-colors">
                Live Performance Metrics
              </h2>
              <p className="text-xs text-[#606060] mt-1 leading-relaxed">
                Interactive heatmaps, pie charts, radar plots, and real-time student modeling F1 &amp; adaptive progression.
              </p>
            </div>
          </Link>

          {/* Card 4: System Configuration */}
          <Link
            to="/admin/config"
            className="group yt-card p-5 rounded-xl flex flex-col justify-between space-y-3 block cursor-pointer bg-[#F0FDF4] border-[#CCFBF1] hover:border-[#00695C] transition-all"
          >
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-full bg-[#E0F2F1] flex items-center justify-center text-[#00695C]">
                <Database className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#00695C] transition-transform group-hover:translate-x-0.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F0F0F] group-hover:text-[#00695C] transition-colors">
                System Configuration
              </h2>
              <p className="text-xs text-[#606060] mt-1 leading-relaxed">
                Calibrate decay lambda (λ), α/β/γ priority weights, mastery thresholds, and evidence weights.
              </p>
            </div>
          </Link>

        </section>

      </main>
    </div>
  );
}
