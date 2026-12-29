import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppShell from './components/layout/AppShell';

// Dashboards
import StudentDashboard from './pages/dashboards/StudentDashboard';
import TeacherDashboard from './pages/dashboards/TeacherDashboard';
import ParentDashboard from './pages/dashboards/ParentDashboard';
import AdminDashboard from './pages/dashboards/AdminDashboard';
import CoordinatorDashboard from './pages/dashboards/CoordinatorDashboard';

// Student Pages
import MyAttendancePage from './pages/student/MyAttendancePage';
import SubjectAnalyticsPage from './pages/student/SubjectAnalyticsPage';
import WhatIfCalculatorPage from './pages/student/WhatIfCalculatorPage';
import AbsenceRecoveryPage from './pages/student/AbsenceRecoveryPage';
import ScoreTrackerPage from './pages/student/ScoreTrackerPage';

// Teacher Pages
import MarkAttendancePage from './pages/teacher/MarkAttendancePage';
import TeacherAnalyticsPage from './pages/teacher/TeacherAnalyticsPage';

// Parent Pages
import ParentAlertsPage from './pages/parent/ParentAlertsPage';
import ChildAttendancePage from './pages/parent/ChildAttendancePage';
import ContactCollegePage from './pages/parent/ContactCollegePage';

// Admin Pages
import AttendanceRecordsPage from './pages/admin/AttendanceRecordsPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';

// Coordinator Pages
import TeacherAvailabilityPage from './pages/coordinator/TeacherAvailabilityPage';
import TimetableSchedulePage from './pages/coordinator/TimetableSchedulePage';

// Shared Pages
import LeaveManagementPage from './pages/common/LeaveManagementPage';
import NotesResourcesPage from './pages/common/NotesResourcesPage';
import FeedbackComplaintsPage from './pages/common/FeedbackComplaintsPage';
import LoginPage from './pages/common/LoginPage';

// Role-based Router for '/dashboard'
const RoleDashboardRouter = () => {
  const { user } = useAuth();
  switch (user?.role) {
    case 'teacher':
      return <TeacherDashboard />;
    case 'parent':
      return <ParentDashboard />;
    case 'admin':
      return <AdminDashboard />;
    case 'coordinator':
      return <CoordinatorDashboard />;
    case 'student':
    default:
      return <StudentDashboard />;
  }
};

// Protected Route wrapper with AppShell
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7F8F5] flex flex-col items-center justify-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mb-3" />
        <p className="font-serif text-sm tracking-wide">Loading SAIQ Platform...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <AppShell>{children}</AppShell>;
};

export const App = () => {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public Login Route */}
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />}
      />

      {/* Main Dynamic Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <RoleDashboardRouter />
          </ProtectedRoute>
        }
      />

      {/* Student Specific Routes */}
      <Route
        path="/attendance/my"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <MyAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/simulator/what-if"
        element={
          <ProtectedRoute allowedRoles={['student', 'parent', 'teacher']}>
            <WhatIfCalculatorPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/recovery/missed-classes"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <AbsenceRecoveryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/academics/scores"
        element={
          <ProtectedRoute allowedRoles={['student', 'parent', 'teacher', 'admin']}>
            <ScoreTrackerPage />
          </ProtectedRoute>
        }
      />

      {/* Analytics Routes */}
      <Route
        path="/analytics/subjects"
        element={
          <ProtectedRoute>
            <SubjectAnalyticsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/analytics/class"
        element={
          <ProtectedRoute allowedRoles={['teacher', 'admin', 'coordinator']}>
            <TeacherAnalyticsPage />
          </ProtectedRoute>
        }
      />

      {/* Teacher Routes */}
      <Route
        path="/attendance/mark"
        element={
          <ProtectedRoute allowedRoles={['teacher', 'admin']}>
            <MarkAttendancePage />
          </ProtectedRoute>
        }
      />

      {/* Parent Routes */}
      <Route
        path="/parent/alerts"
        element={
          <ProtectedRoute allowedRoles={['parent']}>
            <ParentAlertsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/child-attendance"
        element={
          <ProtectedRoute allowedRoles={['parent']}>
            <ChildAttendancePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/parent/contact"
        element={
          <ProtectedRoute allowedRoles={['parent']}>
            <ContactCollegePage />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/records"
        element={
          <ProtectedRoute allowedRoles={['admin', 'coordinator']}>
            <AttendanceRecordsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <UserManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SystemSettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Coordinator Routes */}
      <Route
        path="/coordinator/availability"
        element={
          <ProtectedRoute allowedRoles={['coordinator', 'teacher', 'admin']}>
            <TeacherAvailabilityPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/coordinator/schedule"
        element={
          <ProtectedRoute allowedRoles={['coordinator', 'admin', 'teacher', 'student']}>
            <TimetableSchedulePage />
          </ProtectedRoute>
        }
      />

      {/* Shared Common Routes */}
      <Route
        path="/leaves"
        element={
          <ProtectedRoute>
            <LeaveManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/resources"
        element={
          <ProtectedRoute>
            <NotesResourcesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/feedback"
        element={
          <ProtectedRoute>
            <FeedbackComplaintsPage />
          </ProtectedRoute>
        }
      />

      {/* Root redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
