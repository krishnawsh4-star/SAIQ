import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { NavLink } from 'react-router-dom';
import StatsCard from '../../components/common/StatsCard';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import {
  Users,
  Shield,
  Settings,
  BarChart3,
  BookOpen,
  CalendarCheck,
  ArrowRight,
  TrendingUp,
  FileCheck2,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const AdminDashboard = () => {
  const { user } = useAuth();
  const [analytics, setAnalytics] = useState(null);
  const [settings, setSettings] = useState(null);
  const [recentAudits, setRecentAudits] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [instRes, settRes, auditRes] = await Promise.all([
        api.get('/analytics/institution'),
        api.get('/settings'),
        api.get('/attendance/audit-logs'),
      ]);

      if (instRes.success) setAnalytics(instRes);
      if (settRes.success) setSettings(settRes.settings);
      if (auditRes.success) setRecentAudits((auditRes.logs || []).slice(0, 5));
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Compiling Institutional Executive Metrics...
        </p>
      </div>
    );
  }

  const summary = analytics?.summary || {};
  const thresholds = settings?.attendanceThresholds || { minimumRequired: 75 };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Institution Executive Suite &bull; Office of Academic Affairs</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Institutional Governance & Analytics
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            {settings?.institutionName || 'St. Jude College of Engineering'} &bull; Academic Term {settings?.academicYear}
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <NavLink
            to="/admin/settings"
            className="px-3.5 py-2 bg-[#EEF0EA] hover:bg-[#E4E8DF] text-ink border border-[#DDE1D8] rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Settings className="w-3.5 h-3.5 text-ink-muted" />
            <span>Configure Policies</span>
          </NavLink>
          <NavLink
            to="/admin/records"
            className="px-3.5 py-2 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
          >
            <Shield className="w-3.5 h-3.5 text-[#8B967A]" />
            <span>Audit Trail & Records</span>
          </NavLink>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          kicker="Institution Attendance"
          value={summary.institutionalPercentage || 82.4}
          unit="%"
          label="College-Wide Average"
          status={{
            variant: summary.institutionalPercentage >= thresholds.minimumRequired ? 'safe' : 'critical',
            text: `Policy Min: ${thresholds.minimumRequired}%`,
          }}
          icon={CalendarCheck}
        />
        <StatsCard
          kicker="Enrolled Students"
          value={summary.totalStudents || 3}
          label="Active Student Profiles"
          sublabel="Undergraduate Programs"
          icon={Users}
        />
        <StatsCard
          kicker="Curriculum Scope"
          value={summary.totalSubjects || 5}
          label="Courses Conducted"
          sublabel={`${summary.totalClasses || 1} Active Classes`}
          icon={BookOpen}
        />
        <StatsCard
          kicker="Attendance Events"
          value={summary.totalAttendanceEvents || 198}
          label="Verified Logged Records"
          sublabel="100% Audit-Protected"
          icon={FileCheck2}
        />
      </div>

      {/* Institutional Trends & Policy Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Trend Line Chart */}
        <div className="lg:col-span-8">
          <EditorialCard
            kicker="Longitudinal Analytics"
            title="Institutional Attendance Trend (Semester Timeline)"
            subtitle="Monthly college-wide compliance tracking against configured target threshold"
          >
            <div className="h-64 w-full mt-3">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics?.trends || []} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#DDE1D8" opacity={0.6} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#747B73' }} />
                  <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#747B73' }} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-[#FFFFFF] border border-[#DDE1D8] p-2.5 rounded shadow text-xs">
                            <p className="font-semibold text-ink">{payload[0].payload.month}</p>
                            <p className="text-[#496653] font-medium">
                              Actual: {payload[0].payload.attendance}%
                            </p>
                            <p className="text-ink-muted">
                              Policy Threshold: {payload[0].payload.target}%
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="attendance"
                    stroke="#252A26"
                    strokeWidth={2.5}
                    dot={{ fill: '#252A26', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="target"
                    stroke="#A43E32"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 pt-3 border-t border-[#EEF0EA] flex justify-between text-[11px] text-ink-muted">
              <span className="flex items-center space-x-2">
                <span className="w-3 h-0.5 bg-[#252A26] inline-block" />
                <span>Actual College Attendance</span>
              </span>
              <span className="flex items-center space-x-2">
                <span className="w-3 h-0.5 border-t border-dashed border-[#A43E32] inline-block" />
                <span>Configured Minimum Policy ({thresholds.minimumRequired}%)</span>
              </span>
            </div>
          </EditorialCard>
        </div>

        {/* Recent Audit Corrections */}
        <div className="lg:col-span-4">
          <EditorialCard
            kicker="Audit Trail & Integrity"
            title="Recent Record Corrections"
            subtitle="Manual adjustments logged for compliance"
            action={
              <NavLink
                to="/admin/records"
                className="text-xs text-ink font-semibold flex items-center space-x-1 hover:underline"
              >
                <span>Full Audit Log</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavLink>
            }
          >
            {recentAudits.length === 0 ? (
              <div className="py-10 text-center text-ink-muted">
                <Shield className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#496653]" />
                <p className="text-xs font-medium">No recent manual corrections</p>
                <p className="text-[11px] opacity-70">
                  Any record overridden by faculty or admin logs an immutable audit trail here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF0EA] -my-2">
                {recentAudits.map((log) => (
                  <div key={log._id} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-ink">{log.student?.name}</span>
                      <span className="text-[11px] text-ink-muted font-mono">
                        {log.previousStatus} &rarr; <strong className="text-ink">{log.newStatus}</strong>
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted italic">"{log.reason}"</p>
                    <p className="text-[10px] text-ink-faint">
                      Adjusted by {log.changedBy?.name} &bull; {new Date(log.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </EditorialCard>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
