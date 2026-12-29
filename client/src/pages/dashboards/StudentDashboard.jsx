import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { NavLink } from 'react-router-dom';
import StatsCard from '../../components/common/StatsCard';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import AlertBanner from '../../components/common/AlertBanner';
import QRScannerModal from '../../components/qr/QRScannerModal';
import {
  QrCode,
  CalendarCheck,
  TrendingDown,
  TrendingUp,
  AlertOctagon,
  ArrowRight,
  BookOpen,
  Compass,
  Calculator,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export const StudentDashboard = () => {
  const { user } = useAuth();
  const [intel, setIntel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [recentRecords, setRecentRecords] = useState([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [intelRes, recordsRes] = await Promise.all([
        api.get('/analytics/student'),
        api.get('/attendance/my-records'),
      ]);
      if (intelRes.success) setIntel(intelRes.intelligence);
      if (recordsRes.success) setRecentRecords((recordsRes.records || []).slice(0, 6));
    } catch (err) {
      console.error('Failed to load student dashboard:', err);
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
          Compiling Attendance Intelligence...
        </p>
      </div>
    );
  }

  const overall = intel?.overallPercentage || 0;
  const minThreshold = intel?.minimumRequiredThreshold || 75;
  const isShortage = overall < minThreshold;

  // Chart data
  const chartData = (intel?.subjectBreakdown || []).map((s) => ({
    name: s.subjectCode || s.subjectName.substring(0, 8),
    fullName: s.subjectName,
    percentage: s.percentage,
    target: s.minThreshold,
    color: s.percentage < s.minThreshold ? '#A43E32' : '#496653',
  }));

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Academic Term &bull; Fall Semester 2026</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Welcome back, {user?.name}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Real-time attendance intelligence, recovery forecasting, and classroom check-in.
          </p>
        </div>

        <button
          onClick={() => setQrModalOpen(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm transition-all"
        >
          <QrCode className="w-4 h-4 text-[#8B967A]" />
          <span>Join Active Attendance</span>
        </button>
      </div>

      {/* Critical Shortage Warning Banner (Correction #2) */}
      {isShortage && (
        <AlertBanner
          variant="critical"
          title={`Attendance Shortage Notice: ${overall}% (Threshold: ${minThreshold}%)`}
          message={`Your aggregate attendance is currently below the required ${minThreshold}% minimum standard. ${
            intel?.institutionalPolicy?.examEligibilityNotice ||
            'Students below the threshold risk examination eligibility condonation.'
          }`}
          action={
            <div className="flex items-center space-x-3 mt-2">
              <NavLink
                to="/simulator/what-if"
                className="text-xs font-semibold underline hover:no-underline"
              >
                Launch What-If Simulator &rarr;
              </NavLink>
              <NavLink
                to="/recovery/missed-classes"
                className="text-xs font-semibold underline hover:no-underline"
              >
                Access Absence Recovery Kit &rarr;
              </NavLink>
            </div>
          }
        />
      )}

      {/* Key Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          kicker="Overall Attendance"
          value={overall}
          unit="%"
          label={`${intel?.totalPresent || 0} Attended of ${intel?.totalConducted || 0} Total`}
          status={{
            variant: isShortage ? 'critical' : 'safe',
            text: isShortage ? `Below ${minThreshold}%` : 'In Good Standing',
          }}
          icon={CalendarCheck}
        />
        <StatsCard
          kicker="Total Sessions"
          value={intel?.totalConducted || 0}
          label="Lectures Conducted"
          sublabel={`${intel?.totalAbsent || 0} Absences Logged`}
          icon={BookOpen}
        />
        <StatsCard
          kicker="Subject Shortages"
          value={intel?.shortageSubjectsCount || 0}
          label={`Of ${intel?.subjectsCount || 0} Enrolled Courses`}
          status={{
            variant: intel?.shortageSubjectsCount > 0 ? 'warning' : 'safe',
            text: intel?.shortageSubjectsCount > 0 ? 'Action Required' : 'All Clear',
          }}
          icon={AlertOctagon}
        />
        <StatsCard
          kicker="Excused Leaves"
          value={intel?.totalLeaves || 0}
          label="Approved Leave Days"
          sublabel="Policy: Excused Neutral"
          icon={Clock}
        />
      </div>

      {/* Main Grid: Subject Breakdown & Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Subject Intelligence Table */}
        <div className="lg:col-span-8">
          <EditorialCard
            kicker="Course Catalog Breakdown"
            title="Subject-Wise Attendance Intelligence"
            subtitle="Transparent recovery calculations and buffer tracking"
            action={
              <NavLink
                to="/analytics/subjects"
                className="text-xs text-ink font-semibold flex items-center space-x-1 hover:underline"
              >
                <span>Full Deep Dive</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavLink>
            }
          >
            <div className="overflow-x-auto -mx-5 -my-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                    <th className="py-2.5 px-4 font-semibold">Subject</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Conducted</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Attended</th>
                    <th className="py-2.5 px-3 font-semibold text-center">%</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Required Target</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0EA]">
                  {(intel?.subjectBreakdown || []).map((sub) => (
                    <tr key={sub.subjectId} className="hover:bg-[#FFFFFF] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink">{sub.subjectName}</div>
                        <div className="text-[11px] text-ink-muted font-mono">{sub.subjectCode}</div>
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums text-ink-muted">
                        {sub.totalConducted}
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums font-medium text-ink">
                        {sub.presentCount}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`font-semibold tabular-nums ${
                            sub.percentage < sub.minThreshold ? 'text-[#A43E32]' : 'text-[#496653]'
                          }`}
                        >
                          {sub.percentage}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center text-[11px]">
                        {sub.classesNeededToRecover > 0 ? (
                          <span className="text-[#A43E32] font-semibold">
                            Attend next {sub.classesNeededToRecover}
                          </span>
                        ) : (
                          <span className="text-[#496653]">
                            {sub.safeSkipsRemaining} safe skips
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge
                          variant={
                            sub.riskStatus === 'critical'
                              ? 'critical'
                              : sub.riskStatus === 'at_risk'
                              ? 'warning'
                              : sub.riskStatus === 'exemplary'
                              ? 'exemplary'
                              : 'safe'
                          }
                          size="sm"
                          dot
                        >
                          {sub.riskLabel}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </EditorialCard>
        </div>

        {/* Right Column: Visual Distribution & Quick Tools */}
        <div className="lg:col-span-4 space-y-6">
          {/* Quick Action Tools */}
          <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-5 shadow-sm space-y-3">
            <p className="editorial-kicker">Standout Capabilities</p>
            <h4 className="font-serif text-lg text-ink font-normal">Attendance Tools</h4>

            <NavLink
              to="/simulator/what-if"
              className="flex items-center space-x-3 p-3 rounded border border-[#DDE1D8] hover:border-ink hover:bg-[#EEF0EA] transition-all group"
            >
              <div className="w-8 h-8 rounded bg-[#252A26] text-canvas flex items-center justify-center flex-shrink-0">
                <Calculator className="w-4 h-4 text-[#8B967A]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink group-hover:underline">
                  What-If Scenario Simulator
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  Simulate attending or skipping upcoming classes
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-ink transition-transform group-hover:translate-x-0.5" />
            </NavLink>

            <NavLink
              to="/recovery/missed-classes"
              className="flex items-center space-x-3 p-3 rounded border border-[#DDE1D8] hover:border-ink hover:bg-[#EEF0EA] transition-all group"
            >
              <div className="w-8 h-8 rounded bg-[#252A26] text-canvas flex items-center justify-center flex-shrink-0">
                <Compass className="w-4 h-4 text-[#8B967A]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink group-hover:underline">
                  Absence Recovery Assistant
                </p>
                <p className="text-[11px] text-ink-muted truncate">
                  Catch up on lecture notes & assignments from missed days
                </p>
              </div>
              <ArrowRight className="w-4 h-4 text-ink-muted group-hover:text-ink transition-transform group-hover:translate-x-0.5" />
            </NavLink>
          </div>

          {/* Subject Attendance Visual Chart */}
          <EditorialCard kicker="Course Overview" title="Subject Distribution">
            <div className="h-48 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#747B73' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#747B73' }} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#FFFFFF] border border-[#DDE1D8] p-2 rounded shadow-md text-xs">
                            <p className="font-semibold text-ink">{data.fullName}</p>
                            <p className="text-ink-muted">
                              Attendance: <span className="font-bold text-ink">{data.percentage}%</span>
                            </p>
                            <p className="text-[10px] text-ink-faint">
                              Target Threshold: {data.target}%
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="percentage" radius={[3, 3, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 pt-2 border-t border-[#EEF0EA] flex justify-between text-[11px] text-ink-muted">
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded bg-[#496653] inline-block" />
                <span>&ge; 75% Safe</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-2.5 h-2.5 rounded bg-[#A43E32] inline-block" />
                <span>&lt; 75% Shortage</span>
              </span>
            </div>
          </EditorialCard>
        </div>
      </div>

      {/* QR Scanner Modal */}
      <QRScannerModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        onSuccess={() => {
          loadData();
        }}
      />
    </div>
  );
};

export default StudentDashboard;
