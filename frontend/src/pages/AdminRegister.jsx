import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserCheck, AlertCircle, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function AdminRegister() {
  const [formData, setFormData] = useState({
    admin_id: '',
    name: '',
    email: '',
    password: '',
    confirm_password: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { registerAdmin } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanAdminId = formData.admin_id.trim().toUpperCase();
    const cleanName = formData.name.trim();
    const cleanEmail = (formData.email || '').trim().toLowerCase();

    if (!cleanAdminId) {
      setErrorMessage('Admin ID is required.');
      return;
    }
    if (!/^A[A-Za-z0-9]+$/.test(cleanAdminId)) {
      setErrorMessage("Admin ID must start with 'A' followed by alphanumeric characters (e.g. ADMIN001).");
      return;
    }
    if (!cleanName) {
      setErrorMessage('Full name is required.');
      return;
    }
    if (!cleanEmail) {
      setErrorMessage('Email address is required.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!formData.password) {
      setErrorMessage('Password is required.');
      return;
    }
    if (formData.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (formData.password !== formData.confirm_password) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerAdmin({
        admin_id: cleanAdminId,
        name: cleanName,
        email: cleanEmail,
        password: formData.password,
        confirm_password: formData.confirm_password
      });
      navigate('/admin/dashboard');
    } catch (err) {
      setErrorMessage(err.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8 bg-[#F9F9F9]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md space-y-3">
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#0F0F0F] flex items-center justify-center shadow-xs">
            <span className="font-bold text-sm text-[#00C896]">LAI</span>
          </div>
          <span className="text-2xl font-bold text-[#0F0F0F] tracking-tight">LearnAI</span>
        </div>
        <p className="text-center text-sm text-[#606060]">
          Create Admin Account
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl py-8 px-6 sm:px-8 shadow-sm">

          <div className="mb-6 pb-3 border-b border-[#E5E5E5] flex items-center justify-between">
            <h1 className="text-lg font-semibold text-[#0F0F0F]">Admin Registration</h1>
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-[#F0FFF8] text-[#065F46] border border-[#BBEED0] rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> Admin
            </span>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3 rounded-lg bg-[#FFEBEE] border border-[#FFCDD2] flex items-start gap-2.5 text-xs font-medium text-[#C62828]">
              <AlertCircle className="w-4 h-4 text-[#C62828] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1.5 uppercase tracking-wide">
                Admin ID
              </label>
              <input
                type="text"
                name="admin_id"
                value={formData.admin_id}
                onChange={handleChange}
                placeholder="e.g. ADMIN001"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#CCCCCC] text-[#0F0F0F] placeholder-[#909090] text-sm focus:outline-none focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F] transition-all font-mono uppercase"
              />
              <p className="text-[10px] text-[#909090] mt-1">Must start with 'A' (e.g. ADMIN001, A2026)</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1.5 uppercase tracking-wide">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="e.g. Dr. Research Admin"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#CCCCCC] text-[#0F0F0F] placeholder-[#909090] text-sm focus:outline-none focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1 uppercase tracking-wide">
                Admin Email Address
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="e.g. admin@institution.edu"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#CCCCCC] text-[#0F0F0F] placeholder-[#909090] text-sm focus:outline-none focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F] transition-all"
              />
              <p className="text-[11px] text-[#606060] mt-1">
                <strong className="text-[#4285F4]">Note:</strong> This email must match the Google account you will use for future Google Sign-In.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min. 6 characters"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#CCCCCC] text-[#0F0F0F] placeholder-[#909090] text-sm focus:outline-none focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1.5 uppercase tracking-wide">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirm_password"
                value={formData.confirm_password}
                onChange={handleChange}
                placeholder="Re-enter password"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#CCCCCC] text-[#0F0F0F] placeholder-[#909090] text-sm focus:outline-none focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F] transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-[#0F0F0F] hover:bg-[#333333] text-white font-semibold rounded-full py-2.5 text-sm transition-colors duration-150 inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-98 mt-2 disabled:bg-[#E5E5E5] disabled:text-[#AAAAAA]"
            >
              {isSubmitting ? (
                <span>Creating Account...</span>
              ) : (
                <>
                  <UserCheck className="w-4 h-4" />
                  <span>Create Admin Account</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-[#E5E5E5] text-center">
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-1.5 text-xs text-[#606060] hover:text-[#0F0F0F] font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Already have an admin account? Sign in
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}

