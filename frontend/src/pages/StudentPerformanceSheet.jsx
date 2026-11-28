import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  AlertTriangle,
  ArrowLeft,
  Printer,
  Sparkles,
  BookOpen,
  Brain,
  Eye,
  RefreshCw,
  Search,
  Filter
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { useAuth } from '../context/AuthContext';

export default function StudentPerformanceSheet({ isTeacherView = false }) {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('ALL');

  const fetchPerformance = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('learnai_token') || localStorage.getItem('token');
      let endpoint = '';
      if (isTeacherView && studentId) {
        endpoint = `/api/v1/teacher/students/${encodeURIComponent(studentId)}/performance`;
      } else {
        endpoint = '/api/v1/student/performance';
      }
      const res = await fetch(endpoint, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || `Failed to fetch performance (status ${res.status})`);
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      console.error('Failed to load student performance sheet:', err);
      setError(err.message || 'Failed to fetch student performance data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPerformance();
  }, [studentId, isTeacherView]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F9F9F9] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 border-4 border-[#FF0000] border-t-transparent rounded-full animate-spin mb-4" />
        <h2 className="text-base font-semibold text-[#0F0F0F]">Analyzing Student Learning Records...</h2>
        <p className="text-xs text-[#606060] mt-1 max-w-sm">
          Aggregating Day 1 to Today quizzes, video watch time, focus heartbeats, and mastery growth...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[#F9F9F9] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center mb-4">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-semibold text-[#0F0F0F]">Performance Sheet Error</h2>
        <p className="text-xs text-red-600 mt-1 max-w-md">{error || 'No performance records found.'}</p>
        <button
          onClick={() => navigate(-1)}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2 bg-[#0F0F0F] text-white rounded-lg text-xs font-semibold hover:bg-black transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  // Filter performance table rows
  const filteredTable = (data.performance_table || []).filter((row) => {
    const matchesSearch = row.date.includes(searchTerm) || row.performance_level.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSubject = selectedSubjectFilter === 'ALL' || (row.active_subjects && row.active_subjects.includes(selectedSubjectFilter));
    return matchesSearch && matchesSubject;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Improving':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Improving
          </span>
        );
      case 'Declining':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <TrendingDown className="w-3.5 h-3.5 text-rose-600" /> Declining
          </span>
        );
      case 'Stable':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
            <Minus className="w-3.5 h-3.5 text-blue-600" /> Stable
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Insufficient Data
          </span>
        );
    }
  };

  const getLevelBadge = (level) => {
    switch (level) {
      case 'Mastery':
        return <span className="px-2 py-0.5 text-[11px] font-semibold bg-emerald-100 text-emerald-800 rounded">Mastery</span>;
      case 'Proficient':
        return <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-100 text-blue-800 rounded">Proficient</span>;
      case 'Developing':
        return <span className="px-2 py-0.5 text-[11px] font-semibold bg-amber-100 text-amber-800 rounded">Developing</span>;
      default:
        return <span className="px-2 py-0.5 text-[11px] font-semibold bg-rose-100 text-rose-800 rounded">Needs Support</span>;
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0F0F0F] pb-16 print:bg-white print:p-0">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E5E5E5] px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(isTeacherView ? '/teacher/students' : '/student/dashboard')}
            className="p-1.5 rounded-lg border border-[#E5E5E5] hover:bg-[#F2F2F2] text-[#606060] hover:text-[#0F0F0F] transition-colors"
            title="Go Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#0F0F0F] flex items-center gap-2">
              <span>Student Performance Sheet</span>
              <span className="text-xs px-2 py-0.5 bg-[#F2F2F2] text-[#606060] font-mono rounded">
                Day 1 to Today
              </span>
            </h1>
            <p className="text-xs text-[#606060]">
              {isTeacherView ? `Teacher Evaluation View for ${data.student_name}` : `Personal Learning & Progress Trajectory`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchPerformance}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E5] rounded-lg text-xs font-semibold text-[#606060] hover:bg-[#F2F2F2] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#FF0000] text-white rounded-lg text-xs font-semibold hover:bg-[#D90000] shadow-sm transition-colors"
          >
            <Printer className="w-3.5 h-3.5" /> Download / Print Sheet
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6 print:p-0 print:space-y-4">
        {/* Core Question & Verdict Hero Banner */}
        <div className={`p-5 sm:p-6 rounded-2xl border ${
          data.improvement_status === 'Improving'
            ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-white border-emerald-200'
            : data.improvement_status === 'Declining'
            ? 'bg-gradient-to-r from-rose-50 via-red-50 to-white border-rose-200'
            : 'bg-gradient-to-r from-blue-50 via-indigo-50 to-white border-blue-200'
        }`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[#606060]">Core Diagnostic Verdict</span>
                {getStatusBadge(data.improvement_status)}
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E5E5E5] text-[#0F0F0F] font-semibold font-mono">
                  Roll: {data.student_id}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#FFFFFF] border border-[#E5E5E5] text-[#606060] font-medium">
                  {data.student_year}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0F0F0F]">
                Is {data.student_name} actually improving?
              </h2>
              <p className="text-xs sm:text-sm text-[#404040] max-w-3xl leading-relaxed">
                {data.ai_observation?.trajectory_summary}
              </p>
            </div>

            <div className="flex items-center gap-3 bg-[#FFFFFF] p-4 rounded-xl border border-[#E5E5E5] shadow-xs self-start lg:self-auto min-w-[220px]">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl ${
                data.improvement_status === 'Improving' ? 'bg-emerald-100 text-emerald-700' :
                data.improvement_status === 'Declining' ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
              }`}>
                {data.performance_growth >= 0 ? `+${data.performance_growth}%` : `${data.performance_growth}%`}
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#606060] uppercase">Growth Delta</div>
                <div className="text-sm font-bold text-[#0F0F0F]">
                  Day 1 ({data.baseline_score}%) → Today ({data.latest_score}%)
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section A: Overall Performance Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E5E5E5] shadow-xs">
            <div className="flex items-center justify-between text-[#606060] mb-2">
              <span className="text-xs font-semibold">Overall Performance</span>
              <Award className="w-4 h-4 text-[#FF0000]" />
            </div>
            <div className="text-2xl font-extrabold text-[#0F0F0F]">{data.overall_performance}%</div>
            <div className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <span>{data.improvement_status} trajectory</span>
            </div>
          </div>

          <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E5E5E5] shadow-xs">
            <div className="flex items-center justify-between text-[#606060] mb-2">
              <span className="text-xs font-semibold">Quizzes Completed</span>
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold text-[#0F0F0F]">{data.quizzes_completed}</div>
            <div className="text-[11px] text-[#606060] mt-1">Adaptive sessions tracked</div>
          </div>

          <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E5E5E5] shadow-xs">
            <div className="flex items-center justify-between text-[#606060] mb-2">
              <span className="text-xs font-semibold">Learning Consistency</span>
              <Calendar className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-extrabold text-[#0F0F0F]">{data.learning_consistency}%</div>
            <div className="text-[11px] text-[#606060] mt-1">{data.active_learning_days} active days logged</div>
          </div>

          <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#E5E5E5] shadow-xs">
            <div className="flex items-center justify-between text-[#606060] mb-2">
              <span className="text-xs font-semibold">Growth Since Baseline</span>
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-[#0F0F0F]">
              {data.performance_growth >= 0 ? `+${data.performance_growth}%` : `${data.performance_growth}%`}
            </div>
            <div className="text-[11px] text-[#606060] mt-1">From Day 1 to Today</div>
          </div>

          <div className="col-span-2 md:col-span-1 bg-[#FFFFFF] p-4 rounded-xl border border-[#E5E5E5] shadow-xs">
            <div className="flex items-center justify-between text-[#606060] mb-2">
              <span className="text-xs font-semibold">Timeline Span</span>
              <Clock className="w-4 h-4 text-orange-600" />
            </div>
            <div className="text-sm font-bold text-[#0F0F0F] truncate">{data.day_1_date}</div>
            <div className="text-[11px] text-[#606060] mt-1 truncate">thru {data.today_date} ({data.total_days_tracked} days)</div>
          </div>
        </div>

        {/* Section B: Day 1 to Today – Performance Growth Chart */}
        <section className="bg-[#FFFFFF] p-5 sm:p-6 rounded-2xl border border-[#E5E5E5] shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-[#E5E5E5] pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F0F0F] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#FF0000]" />
                Day 1 to Today – Multi-Metric Performance Growth Chart
              </h3>
              <p className="text-xs text-[#606060]">
                Continuous longitudinal tracking of Quiz accuracy, Video focus retention, and Engagement scores.
              </p>
            </div>
            <div className="flex items-center gap-4 text-[11px] text-[#606060]">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#FF0000] inline-block" /> Composite Overall
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#10B981] inline-block" /> Quiz Accuracy
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#8B5CF6] inline-block" /> Focus Level
              </div>
            </div>
          </div>

          <div className="w-full h-72 sm:h-80">
            {data.growth_chart_data && data.growth_chart_data.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.growth_chart_data} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                  <XAxis dataKey="displayDate" stroke="#909090" fontSize={11} tickLine={false} />
                  <YAxis domain={[0, 100]} stroke="#909090" fontSize={11} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderRadius: '8px',
                      border: '1px solid #E5E5E5',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                      fontSize: '12px'
                    }}
                  />
                  <Line type="monotone" dataKey="overall_score" name="Overall Composite" stroke="#FF0000" strokeWidth={2.5} dot={{ r: 3.5 }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="quiz_score" name="Quiz Accuracy" stroke="#10B981" strokeWidth={1.8} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="learning_progress" name="Focus Level" stroke="#8B5CF6" strokeWidth={1.8} dot={{ r: 2 }} />
                  <Line type="monotone" dataKey="engagement_score" name="Engagement" stroke="#F59E0B" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#606060]">
                No longitudinal timeline points available yet.
              </div>
            )}
          </div>
        </section>

        {/* Section C & D: Subject-Wise Comparison and Skills Radar Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Subject-Wise Performance Comparison */}
          <section className="bg-[#FFFFFF] p-5 sm:p-6 rounded-2xl border border-[#E5E5E5] shadow-xs flex flex-col justify-between">
            <div className="mb-4 border-b border-[#E5E5E5] pb-3">
              <h3 className="text-sm font-bold text-[#0F0F0F] flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                Subject-Wise Performance Comparison (Initial vs Today)
              </h3>
              <p className="text-xs text-[#606060]">
                Benchmark comparison of subject scores since Day 1 baseline.
              </p>
            </div>

            <div className="w-full h-64">
              {data.subject_comparison && data.subject_comparison.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.subject_comparison} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                    <XAxis dataKey="subject" stroke="#909090" fontSize={11} tickLine={false} />
                    <YAxis domain={[0, 100]} stroke="#909090" fontSize={11} tickLine={false} unit="%" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '8px',
                        border: '1px solid #E5E5E5',
                        fontSize: '12px'
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="initial_score" name="Day 1 Baseline" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="current_score" name="Current Score" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#606060]">
                  No subject comparison records.
                </div>
              )}
            </div>

            {/* Subject growth badges */}
            <div className="mt-4 pt-3 border-t border-[#F0F0F0] grid grid-cols-3 gap-2 text-center">
              {(data.subject_comparison || []).map((sub) => (
                <div key={sub.subject} className="bg-[#F9F9F9] p-2 rounded-lg border border-[#E5E5E5]">
                  <div className="text-[11px] font-bold text-[#0F0F0F]">{sub.subject}</div>
                  <div className={`text-xs font-extrabold ${sub.growth >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {sub.growth >= 0 ? `+${sub.growth}%` : `${sub.growth}%`}
                  </div>
                  <div className="text-[10px] text-[#606060]">{sub.quizzes} quizzes</div>
                </div>
              ))}
            </div>
          </section>

          {/* Skills and Knowledge Radar Chart */}
          <section className="bg-[#FFFFFF] p-5 sm:p-6 rounded-2xl border border-[#E5E5E5] shadow-xs flex flex-col justify-between">
            <div className="mb-4 border-b border-[#E5E5E5] pb-3">
              <h3 className="text-sm font-bold text-[#0F0F0F] flex items-center gap-2">
                <Brain className="w-4 h-4 text-purple-600" />
                Skills & Knowledge Mastery Radar (6 Dimensions)
              </h3>
              <p className="text-xs text-[#606060]">
                Holistic view of cognitive retention, accuracy, and engagement profile.
              </p>
            </div>

            <div className="w-full h-64">
              {data.radar_dimensions && data.radar_dimensions.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={data.radar_dimensions} margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                    <PolarGrid stroke="#E5E5E5" />
                    <PolarAngleAxis dataKey="dimension" stroke="#606060" fontSize={10} />
                    <PolarRadiusAxis domain={[0, 100]} stroke="#909090" fontSize={9} />
                    <Radar name="Student Score" dataKey="score" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.4} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderRadius: '8px',
                        border: '1px solid #E5E5E5',
                        fontSize: '12px'
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-[#606060]">
                  No radar dimensions available.
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-[#F0F0F0] text-center text-[11px] text-[#606060]">
              Balanced score across 6 cognitive dimensions calibrated from interaction & quiz response latencies.
            </div>
          </section>
        </div>

        {/* Section E: Learning Activity Heatmap (GitHub Calendar Contribution style) */}
        <section className="bg-[#FFFFFF] p-5 sm:p-6 rounded-2xl border border-[#E5E5E5] shadow-xs">
          <div className="mb-4 border-b border-[#E5E5E5] pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0F0F0F] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Daily Learning Activity Heatmap (Day 1 to Today)
              </h3>
              <p className="text-xs text-[#606060]">
                Daily log of student video watch sessions, quiz attempts, and active focus heartbeats.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-[#606060]">
              <span>Less</span>
              <span className="w-3 h-3 rounded-xs bg-[#EBEDF0]" />
              <span className="w-3 h-3 rounded-xs bg-[#9BE9A8]" />
              <span className="w-3 h-3 rounded-xs bg-[#40C463]" />
              <span className="w-3 h-3 rounded-xs bg-[#30A14E]" />
              <span className="w-3 h-3 rounded-xs bg-[#216E39]" />
              <span>More</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 p-3 bg-[#F9F9F9] rounded-xl border border-[#E5E5E5] max-h-40 overflow-y-auto">
            {(data.activity_heatmap || []).map((h) => {
              const bgColors = [
                'bg-[#EBEDF0]',
                'bg-[#9BE9A8]',
                'bg-[#40C463]',
                'bg-[#30A14E]',
                'bg-[#216E39]'
              ];
              const c = bgColors[h.level] || 'bg-[#EBEDF0]';
              return (
                <div
                  key={h.date}
                  className={`w-4 h-4 rounded-xs ${c} transition-transform hover:scale-125 cursor-pointer relative group`}
                  title={`${h.date}: ${h.count} learning activities`}
                />
              );
            })}
          </div>
          <div className="mt-2 text-right text-[11px] text-[#909090]">
            Tracked across {data.total_days_tracked} calendar days ({data.active_learning_days} active sessions)
          </div>
        </section>

        {/* Section F: Detailed Student Performance Sheet Table */}
        <section className="bg-[#FFFFFF] rounded-2xl border border-[#E5E5E5] shadow-xs overflow-hidden">
          <div className="p-5 border-b border-[#E5E5E5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#0F0F0F]">
                Detailed Performance History Log (Day-by-Day)
              </h3>
              <p className="text-xs text-[#606060]">
                Date-by-date breakdown of quizzes, accuracy, video study time, distraction counts, and mastery level.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#909090] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter date or level..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#F9F9F9] border border-[#E5E5E5] rounded-lg focus:outline-hidden focus:border-[#FF0000] w-44"
                />
              </div>

              <select
                value={selectedSubjectFilter}
                onChange={(e) => setSelectedSubjectFilter(e.target.value)}
                className="text-xs bg-[#F9F9F9] border border-[#E5E5E5] rounded-lg px-2.5 py-1.5 focus:outline-hidden focus:border-[#FF0000] text-[#606060]"
              >
                <option value="ALL">All Subjects</option>
                <option value="DAA">DAA</option>
                <option value="SE">SE</option>
                <option value="ML">ML</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F9F9F9] border-b border-[#E5E5E5] text-[#606060] font-semibold">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Active Subjects</th>
                  <th className="py-3 px-4">Quizzes Taken</th>
                  <th className="py-3 px-4">Quiz Accuracy</th>
                  <th className="py-3 px-4">Videos Watched</th>
                  <th className="py-3 px-4">Study Time</th>
                  <th className="py-3 px-4">Focus Rate</th>
                  <th className="py-3 px-4">Distractions</th>
                  <th className="py-3 px-4 text-right">Performance Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E5E5]">
                {filteredTable.length > 0 ? (
                  filteredTable.map((row) => (
                    <tr key={row.date} className="hover:bg-[#F9F9F9] transition-colors">
                      <td className="py-3 px-4 font-mono font-medium text-[#0F0F0F]">{row.date}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1">
                          {(row.active_subjects || []).map((s) => (
                            <span key={s} className="px-1.5 py-0.5 rounded bg-[#F2F2F2] text-[#0F0F0F] text-[10px] font-semibold">
                              {s}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4 font-semibold">{row.quizzes_taken}</td>
                      <td className="py-3 px-4 font-semibold text-emerald-600">{row.quiz_accuracy}%</td>
                      <td className="py-3 px-4">{row.videos_watched}</td>
                      <td className="py-3 px-4">{row.study_time_minutes} min</td>
                      <td className="py-3 px-4 text-purple-600 font-semibold">{row.focus_rate}%</td>
                      <td className="py-3 px-4 text-rose-600">{row.distractions}</td>
                      <td className="py-3 px-4 text-right">{getLevelBadge(row.performance_level)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-xs text-[#606060]">
                      No records match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Section G: Automated Observation / AI Performance Recommendation */}
        <section className="bg-[#FFFFFF] p-5 sm:p-6 rounded-2xl border border-[#E5E5E5] shadow-xs">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-5 h-5 text-[#FF0000]" />
            <h3 className="text-sm font-bold text-[#0F0F0F]">AI Pedagogical Observation & Recommendation</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
              <span className="font-bold text-emerald-800 uppercase text-[10px]">Identified Strengths</span>
              <p className="text-emerald-900 leading-relaxed">{data.ai_observation?.strengths}</p>
            </div>

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
              <span className="font-bold text-amber-800 uppercase text-[10px]">Areas Needing Attention</span>
              <p className="text-amber-900 leading-relaxed">{data.ai_observation?.areas_for_improvement}</p>
            </div>

            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl space-y-1">
              <span className="font-bold text-blue-800 uppercase text-[10px]">Actionable Recommendation</span>
              <p className="text-blue-900 leading-relaxed">{data.ai_observation?.actionable_recommendation}</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
