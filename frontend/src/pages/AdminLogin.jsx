import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, AlertCircle, ShieldCheck, Lock } from 'lucide-react';
import GoogleSignInButton from '../components/GoogleSignInButton';

export default function AdminLogin() {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const { loginAdmin } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!adminId.trim()) {
      setErrorMessage('Please enter your Admin ID.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginAdmin(adminId.trim(), password);
      navigate('/admin/dashboard');
    } catch (err) {
      setErrorMessage(err.message || 'Login failed. Please verify your credentials.');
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
          Research & System Administration Portal
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-[#FFFFFF] border border-[#E5E5E5] rounded-xl py-8 px-6 sm:px-8 shadow-sm">

          <div className="mb-6 pb-3 border-b border-[#E5E5E5] flex items-center justify-between">
            <h1 className="text-lg font-semibold text-[#0F0F0F]">Admin Sign In</h1>
            <span className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 bg-[#F2F2F2] text-[#606060] rounded-full">
              <Lock className="w-3.5 h-3.5 text-[#0F0F0F]" /> Restricted
            </span>
          </div>

          {/* Admin badge */}
          <div className="mb-5 p-3 rounded-lg bg-[#F0FFF8] border border-[#BBF7D0] flex items-center gap-2.5 text-xs font-medium text-[#065F46]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Administrator access — Research &amp; Evidence-Aware Analytics panel.</span>
          </div>

          {errorMessage && (
            <div className="mb-5 p-3 rounded-lg bg-[#FFEBEE] border border-[#FFCDD2] flex items-start gap-2.5 text-xs font-medium text-[#C62828]">
              <AlertCircle className="w-4 h-4 text-[#C62828] shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Prominent Continue with Google button */}
          <div className="space-y-4 mb-5">
            <GoogleSignInButton
              role="admin"
              onSuccess={() => {
                navigate('/admin/dashboard');
              }}
              onError={(err) => setErrorMessage(err)}
            />

            <div className="relative flex items-center justify-center">
              <div className="border-t border-[#E5E5E5] w-full" />
              <span className="bg-[#FFFFFF] px-3 text-[11px] font-semibold text-[#909090] uppercase tracking-wider">
                or sign in with Admin ID
              </span>
              <div className="border-t border-[#E5E5E5] w-full" />
            </div>
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1.5 uppercase tracking-wide">
                Admin ID
              </label>
              <input
                type="text"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="e.g. ADMIN001"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FFFFFF] border border-[#CCCCCC] text-[#0F0F0F] placeholder-[#909090] text-sm focus:outline-none focus:border-[#0F0F0F] focus:ring-1 focus:ring-[#0F0F0F] transition-all font-mono uppercase"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F0F0F] mb-1.5 uppercase tracking-wide">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
                <span>Authenticating...</span>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Admin Sign In</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-[#E5E5E5] text-center space-y-2">
            <p className="text-xs text-[#606060]">
              Don't have an admin account?{' '}
              <Link to="/admin/register" className="text-[#0F0F0F] font-semibold hover:text-[#FF0000] transition-colors">
                Register here
              </Link>
            </p>
            <p className="text-xs text-[#909090]">
              Not an admin?{' '}
              <Link to="/login" className="text-[#606060] hover:text-[#0F0F0F] transition-colors">
                Student / Teacher login
              </Link>
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}

