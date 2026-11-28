import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Plus,
  Search,
  Lock,
  Globe,
  Clock,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  Play,
  Flame,
  CheckCircle2,
  Copy,
  Check
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function StudentStudyRooms() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [quickJoinId, setQuickJoinId] = useState('');
  const [joinError, setJoinError] = useState('');

  // Form data for creating a room
  const [formData, setFormData] = useState({
    name: '',
    subject: 'DAA',
    description: '',
    room_id: '',
    is_private: false,
    passcode: '',
    max_participants: 10
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const fetchRooms = async (search = '') => {
    setLoading(true);
    const token = localStorage.getItem('learnai_token');
    try {
      const url = `/api/v1/study-rooms${search ? `?search=${encodeURIComponent(search)}` : ''}`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setRooms(data);
      }
    } catch (err) {
      console.error('Failed to fetch study rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms(searchQuery);
  }, [searchQuery]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!formData.name.trim()) {
      setCreateError('Please enter a room name.');
      return;
    }

    if (!formData.subject.trim()) {
      setCreateError('Please specify a subject.');
      return;
    }

    if (formData.is_private && !formData.passcode.trim()) {
      setCreateError('Please provide a passcode for private rooms.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('learnai_token');
    try {
      const res = await fetch('/api/v1/study-rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || 'Failed to create room.');
      }
      setShowCreateModal(false);
      navigate(`/student/study-room/${data.room_id}`);
    } catch (err) {
      setCreateError(err.message || 'Error creating room.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickJoin = (e) => {
    e.preventDefault();
    const cleanId = quickJoinId.trim().toUpperCase();
    if (!cleanId) {
      setJoinError('Please enter a Room ID.');
      return;
    }
    navigate(`/student/study-room/${cleanId}`);
  };

  const copyRoomId = (e, id) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] text-[#0F0F0F] pb-16">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E5E5E5] px-4 sm:px-8 py-3.5 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/student/dashboard')}
            className="p-1.5 rounded-lg border border-[#E5E5E5] hover:bg-[#F2F2F2] text-[#606060] hover:text-[#0F0F0F] transition-colors cursor-pointer"
            title="Back to Student Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#0F0F0F] flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 text-white">
                <Users className="w-4 h-4" />
              </span>
              <span>Virtual Study Rooms</span>
              <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-800 font-semibold rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Collaborative Learning
              </span>
            </h1>
            <p className="text-xs text-[#606060]">
              Study in real-time with peers, synchronize focus sessions, and master subjects together.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF0000] text-white rounded-lg text-xs font-semibold hover:bg-[#D90000] shadow-sm transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Create Study Room
        </button>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
        {/* Banner with Quick Join & Action Hub */}
        <section className="bg-gradient-to-r from-indigo-900 via-purple-900 to-[#1E1B4B] text-white rounded-2xl p-6 sm:p-8 shadow-md relative overflow-hidden">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 bg-white/10 backdrop-blur-md rounded-full text-indigo-200 border border-white/10">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Focus With Friends · Synchronized Pomodoro
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Boost Accountability in Virtual Study Rooms
            </h2>
            <p className="text-xs sm:text-sm text-indigo-100 leading-relaxed">
              Join a shared 25-minute Pomodoro focus session. Track live peer presence, share doubts over real-time chat, and celebrate completed milestones together!
            </p>

            {/* Quick Join By Room ID */}
            <form onSubmit={handleQuickJoin} className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
              <input
                type="text"
                placeholder="Enter Room ID (e.g. DSA2026)..."
                value={quickJoinId}
                onChange={(e) => {
                  setQuickJoinId(e.target.value);
                  setJoinError('');
                }}
                className="px-4 py-2.5 rounded-xl bg-white/15 border border-white/20 text-white placeholder-indigo-200 text-xs font-mono uppercase focus:outline-hidden focus:bg-white/25 transition-all flex-1"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-white text-indigo-950 font-bold text-xs hover:bg-indigo-50 shadow-sm transition-colors cursor-pointer shrink-0"
              >
                Join Room
              </button>
            </form>
            {joinError && <p className="text-xs text-rose-300">{joinError}</p>}
          </div>
        </section>

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#909090] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by room name, subject (DAA, ML, SE), or Room ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl focus:outline-hidden focus:border-[#FF0000] text-[#0F0F0F]"
            />
          </div>

          <div className="text-xs text-[#606060] font-medium">
            <span>Showing <strong className="text-[#0F0F0F]">{rooms.length}</strong> active study room(s)</span>
          </div>
        </div>

        {/* Active Study Rooms Grid */}
        {loading ? (
          <div className="py-16 text-center">
            <div className="w-8 h-8 border-4 border-[#FF0000] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-[#606060]">Loading live study rooms...</p>
          </div>
        ) : rooms.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-2xl p-12 text-center space-y-3">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-[#0F0F0F]">No Active Study Rooms Found</h3>
            <p className="text-xs text-[#606060] max-w-sm mx-auto">
              Be the first to start a group study session! Invite your classmates to collaborate in real-time.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF0000] text-white rounded-lg text-xs font-semibold hover:bg-[#D90000] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create First Room
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.map((room) => {
              const timerMins = room.timer ? Math.floor(room.timer.seconds_remaining / 60) : 25;
              const timerSecs = room.timer ? String(room.timer.seconds_remaining % 60).padStart(2, '0') : '00';
              const isRunning = room.timer?.status === 'running';

              return (
                <div
                  key={room.room_id}
                  onClick={() => navigate(`/student/study-room/${room.room_id}`)}
                  className="bg-[#FFFFFF] border border-[#E5E5E5] hover:border-indigo-400 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {room.subject}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {room.active_participants_count} Online
                        </span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#0F0F0F] group-hover:text-indigo-600 transition-colors">
                        {room.name}
                      </h3>
                      <p className="text-xs text-[#606060] line-clamp-2 mt-1">
                        {room.description || 'No description provided.'}
                      </p>
                    </div>

                    {/* Room ID with 1-click copy */}
                    <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-[#F9F9F9] border border-[#E5E5E5]">
                      <span className="text-[#606060] font-mono">
                        Room ID: <strong className="text-[#0F0F0F]">{room.room_id}</strong>
                      </span>
                      <button
                        onClick={(e) => copyRoomId(e, room.room_id)}
                        className="text-[#606060] hover:text-[#0F0F0F] p-1 rounded-sm transition-colors cursor-pointer"
                        title="Copy Room ID"
                      >
                        {copiedId === room.room_id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Room status & Join button */}
                  <div className="pt-3 border-t border-[#F0F0F0] space-y-3">
                    <div className="flex items-center justify-between text-xs text-[#606060]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-600" />
                        {isRunning ? `Focusing: ${timerMins}:${timerSecs}` : `Timer: ${timerMins}m session`}
                      </span>
                      <span>By {room.created_by_name}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#909090]">
                        Max: {room.max_participants} students
                      </span>
                      <button className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F0F0F] group-hover:bg-[#FF0000] text-white text-xs font-semibold transition-colors">
                        <span>Enter Room</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div className="bg-[#FFFFFF] rounded-2xl max-w-lg w-full border border-[#E5E5E5] shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0F0F0]">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                <h2 className="font-bold text-base text-[#0F0F0F]">Create Virtual Study Room</h2>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-md text-[#909090] hover:text-[#0F0F0F] hover:bg-[#F2F2F2] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-lg bg-[#FFEBEE] border border-[#FFCDD2] text-xs font-medium text-[#C62828]">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#0F0F0F] mb-1">Room Name *</label>
                <input
                  type="text"
                  placeholder="e.g. DSA Recursive Problem Solving"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#F9F9F9] border border-[#CCCCCC] rounded-lg focus:outline-hidden focus:border-[#FF0000]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0F0F0F] mb-1">Subject *</label>
                  <select
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#CCCCCC] rounded-lg focus:outline-hidden focus:border-[#FF0000]"
                  >
                    <option value="DAA">DAA (Algorithms)</option>
                    <option value="ML">Machine Learning</option>
                    <option value="SE">Software Engineering</option>
                    <option value="DBMS">Database Systems</option>
                    <option value="General">General / Open Study</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#0F0F0F] mb-1">Custom Room ID (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. DSA2026"
                    value={formData.room_id}
                    onChange={(e) => setFormData({ ...formData, room_id: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#CCCCCC] rounded-lg font-mono uppercase focus:outline-hidden focus:border-[#FF0000]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0F0F0F] mb-1">Description / Study Agenda</label>
                <textarea
                  rows={2}
                  placeholder="What topics are you preparing? What should classmates expect?"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2 bg-[#F9F9F9] border border-[#CCCCCC] rounded-lg focus:outline-hidden focus:border-[#FF0000]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block font-semibold text-[#0F0F0F] mb-1">Max Participants</label>
                  <select
                    value={formData.max_participants}
                    onChange={(e) => setFormData({ ...formData, max_participants: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 bg-[#F9F9F9] border border-[#CCCCCC] rounded-lg focus:outline-hidden focus:border-[#FF0000]"
                  >
                    <option value={5}>5 students</option>
                    <option value={10}>10 students (Standard)</option>
                    <option value={15}>15 students</option>
                    <option value={20}>20 students (Large)</option>
                  </select>
                </div>

                <div className="pt-4">
                  <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#0F0F0F]">
                    <input
                      type="checkbox"
                      checked={formData.is_private}
                      onChange={(e) => setFormData({ ...formData, is_private: e.target.checked })}
                      className="rounded-sm text-[#FF0000] focus:ring-0"
                    />
                    <span>Make Private (Passcode Protected)</span>
                  </label>
                </div>
              </div>

              {formData.is_private && (
                <div>
                  <label className="block font-semibold text-[#0F0F0F] mb-1">Passcode *</label>
                  <input
                    type="password"
                    placeholder="Enter room password for your group"
                    value={formData.passcode}
                    onChange={(e) => setFormData({ ...formData, passcode: e.target.value })}
                    className="w-full px-3.5 py-2 bg-[#F9F9F9] border border-[#CCCCCC] rounded-lg focus:outline-hidden focus:border-[#FF0000]"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F0F0F0]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-[#CCCCCC] rounded-lg font-semibold text-[#606060] hover:bg-[#F2F2F2]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#FF0000] text-white rounded-lg font-semibold hover:bg-[#D90000] disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {isSubmitting ? 'Creating Room...' : 'Create & Enter Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
