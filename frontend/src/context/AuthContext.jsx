import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Two separate token keys: regular users vs admin
const REGULAR_TOKEN_KEY = 'learnai_token';
const ADMIN_TOKEN_KEY = 'learnai_admin_token';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore authenticated session on initial mount
  useEffect(() => {
    const restoreSession = async () => {
      // Check admin token first, then regular token
      const adminToken = localStorage.getItem(ADMIN_TOKEN_KEY);
      const regularToken = localStorage.getItem(REGULAR_TOKEN_KEY);
      const storedToken = adminToken || regularToken;

      if (!storedToken) {
        setUser(null);
        setToken(null);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/v1/auth/me', {
          headers: { 'Authorization': `Bearer ${storedToken}` }
        });

        if (res.ok) {
          const userData = await res.json();
          setUser(userData);
          setToken(storedToken);
        } else {
          localStorage.removeItem(ADMIN_TOKEN_KEY);
          localStorage.removeItem(REGULAR_TOKEN_KEY);
          setUser(null);
          setToken(null);
        }
      } catch (err) {
        console.error('Session restore failed:', err);
        localStorage.removeItem(ADMIN_TOKEN_KEY);
        localStorage.removeItem(REGULAR_TOKEN_KEY);
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // ── Regular user login (student / teacher) ──────────────────────────────
  const login = async (identifier, password) => {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || data.message || 'Login failed. Please check credentials.');

    localStorage.setItem(REGULAR_TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // ── Admin login ──────────────────────────────────────────────────────────
  const loginAdmin = async (adminId, password) => {
    const res = await fetch('/api/v1/auth/login/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin_id: adminId, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || data.message || 'Admin login failed.');

    localStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // ── Admin registration ───────────────────────────────────────────────────
  const registerAdmin = async (adminData) => {
    const res = await fetch('/api/v1/auth/register/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(adminData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || data.message || 'Admin registration failed.');

    localStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // ── Student registration ─────────────────────────────────────────────────
  const registerStudent = async (studentData) => {
    const res = await fetch('/api/v1/auth/register/student', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(studentData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || data.message || 'Student registration failed.');

    localStorage.setItem(REGULAR_TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // ── Teacher registration ─────────────────────────────────────────────────
  const registerTeacher = async (teacherData) => {
    const res = await fetch('/api/v1/auth/register/teacher', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(teacherData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || data.message || 'Teacher registration failed.');

    localStorage.setItem(REGULAR_TOKEN_KEY, data.access_token);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // ── Google OAuth login (student / teacher / admin) ───────────────────────
  const loginWithGoogle = async (credential, targetRole = null) => {
    const res = await fetch('/api/v1/auth/google-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential, role: targetRole })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.detail || data.message || 'Google authentication failed.');
    }

    if (data.user.role === 'admin') {
      localStorage.setItem(ADMIN_TOKEN_KEY, data.access_token);
    } else {
      localStorage.setItem(REGULAR_TOKEN_KEY, data.access_token);
    }
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  };

  // ── Logout ───────────────────────────────────────────────────────────────
  const logout = async () => {
    if (token) {
      try {
        await fetch('/api/v1/auth/logout', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } catch (err) {
        console.warn('Logout notification request failed:', err);
      }
    }
    localStorage.removeItem(REGULAR_TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      login,
      loginAdmin,
      registerAdmin,
      registerStudent,
      registerTeacher,
      loginWithGoogle,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
