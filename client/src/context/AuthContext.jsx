import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export const DEMO_CREDENTIALS = {
  student: { email: 'aarav@saiq.edu', name: 'Aarav Sharma (At Risk, 68%)', role: 'student' },
  student_high: { email: 'maya@saiq.edu', name: 'Maya Patel (Exemplary, 92%)', role: 'student' },
  teacher: { email: 'elena@saiq.edu', name: 'Prof. Elena Vance', role: 'teacher' },
  parent: { email: 'rajiv@saiq.edu', name: 'Rajiv Sharma (Parent of Aarav)', role: 'parent' },
  admin: { email: 'admin@saiq.edu', name: 'Dr. Katherine Howard (Admin)', role: 'admin' },
  coordinator: { email: 'coordinator@saiq.edu', name: 'Dr. Marcus Reed (Coordinator)', role: 'coordinator' },
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('saiq_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [profile, setProfile] = useState(null);
  const [linkedStudents, setLinkedStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const data = await api.get('/auth/me');
      if (data.success) {
        setUser(data.user);
        setProfile(data.profile);
        setLinkedStudents(data.linkedStudents || []);
        localStorage.setItem('saiq_user', JSON.stringify(data.user));
      }
    } catch (err) {
      console.warn('Failed to fetch user session:', err.message);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('saiq_token');
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }

    const handleLogout = () => {
      setUser(null);
      setProfile(null);
      setLinkedStudents([]);
    };
    window.addEventListener('auth_logout', handleLogout);
    return () => window.removeEventListener('auth_logout', handleLogout);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.success) {
      localStorage.setItem('saiq_token', res.token);
      localStorage.setItem('saiq_user', JSON.stringify(res.user));
      setUser(res.user);
      setProfile(res.profile);
      setLinkedStudents(res.linkedStudents || []);
      return res;
    }
    throw new Error(res.message || 'Login failed');
  };

  const quickLogin = async (key) => {
    const cred = DEMO_CREDENTIALS[key];
    if (!cred) throw new Error('Unknown demo account');
    return await login(cred.email, 'Demo@123');
  };

  const logout = () => {
    localStorage.removeItem('saiq_token');
    localStorage.removeItem('saiq_user');
    setUser(null);
    setProfile(null);
    setLinkedStudents([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        linkedStudents,
        loading,
        login,
        quickLogin,
        logout,
        refreshProfile: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
