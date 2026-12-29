import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { NavLink } from 'react-router-dom';
import StatsCard from '../../components/common/StatsCard';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import AlertBanner from '../../components/common/AlertBanner';
import {
  Users,
  AlertTriangle,
  CalendarCheck,
  CheckCircle2,
  Mail,
  Smartphone,
  ArrowRight,
  Clock,
  ShieldCheck,
  Send,
} from 'lucide-react';

export const ParentDashboard = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChildIndex, setSelectedChildIndex] = useState(0);
  const [unacknowledgedAlerts, setUnacknowledgedAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAcknowledging, setIsAcknowledging] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [childRes, notifRes] = await Promise.all([
        api.get('/parent/children'),
        api.get('/parent/notifications'),
      ]);

      if (childRes.success) {
        setChildren(childRes.children || []);
      }
      if (notifRes.success) {
        const unacked = (notifRes.notifications || []).filter(
          (n) => n.requiresAcknowledgement && !n.acknowledged
        );
        setUnacknowledgedAlerts(unacked);
      }
    } catch (err) {
      console.error('Failed to load parent dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAcknowledge = async (alertId) => {
    try {
      setIsAcknowledging(true);
      const res = await api.post(`/parent/notifications/${alertId}/acknowledge`, {
        note: `Acknowledged by parent ${user?.name} via Parent Portal.`,
      });
      if (res.success) {
        alert('Alert acknowledged and institutional receipt confirmed.');
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Error acknowledging alert');
    } finally {
      setIsAcknowledging(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Synchronizing Ward Academic Records...
        </p>
      </div>
    );
  }

  const child = children[selectedChildIndex] || null;
  const isShortage = child ? child.overallPercentage < child.minimumRequiredThreshold : false;

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Guardian Portal &bull; Verified Parent Access</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Guardian Overview: {user?.name}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Monitoring academic attendance, institutional alert receipts, and course progression for linked students.
          </p>
        </div>

        {children.length > 1 && (
          <div className="flex items-center space-x-2">
            <span className="editorial-kicker">Select Ward:</span>
            <select
              value={selectedChildIndex}
              onChange={(e) => setSelectedChildIndex(Number(e.target.value))}
              className="text-xs py-1 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded font-semibold text-ink"
            >
              {children.map((c, idx) => (
                <option key={idx} value={idx}>
                  {c.name} ({c.rollNumber})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Unacknowledged Shortage Alerts Notice (Correction #3) */}
      {unacknowledgedAlerts.length > 0 && (
        <div className="p-4 bg-[#F8ECEB] border border-[#E8C5C1] rounded-md shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-[#A43E32] flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-[#A43E32] uppercase tracking-wide">
                  Formal Institutional Attendance Shortage Notice
                </h4>
                <p className="text-xs text-[#252A26] mt-0.5 leading-relaxed">
                  {unacknowledgedAlerts[0].message}
                </p>
                <p className="text-[11px] text-ink-muted mt-1">
                  Institutional policy requires parent confirmation of attendance warnings.
                </p>
              </div>
            </div>

            <button
              onClick={() => handleAcknowledge(unacknowledgedAlerts[0]._id)}
              disabled={isAcknowledging}
              className="px-4 py-2 bg-[#A43E32] hover:bg-[#8E3328] text-white rounded text-xs font-semibold shadow-sm transition-colors flex items-center justify-center space-x-1.5 flex-shrink-0"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isAcknowledging ? 'Recording...' : 'Acknowledge Notice'}</span>
            </button>
          </div>
        </div>
      )}

      {child && (
        <>
          {/* Ward Summary Profile Banner */}
          <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <div className="w-14 h-14 rounded-full bg-[#252A26] text-canvas font-serif flex items-center justify-center font-bold text-xl flex-shrink-0">
                {child.name.charAt(0)}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-serif text-xl text-ink font-normal">{child.name}</h3>
                  <Badge variant="neutral" size="sm">
                    {child.relationship}
                  </Badge>
                </div>
                <p className="text-xs text-ink-muted mt-0.5">
                  Roll No: <span className="font-mono font-medium text-ink">{child.rollNumber}</span> &bull; Class:{' '}
                  <span className="font-medium text-ink">{child.className}</span> ({child.classCode})
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <NavLink
                to="/parent/alerts"
                className="px-3.5 py-2 bg-[#EEF0EA] hover:bg-[#E4E8DF] text-ink border border-[#DDE1D8] rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
              >
                <Smartphone className="w-3.5 h-3.5 text-ink-muted" />
                <span>Simulated SMS & Alerts</span>
              </NavLink>
              <NavLink
                to="/parent/contact"
                className="px-3.5 py-2 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-[#8B967A]" />
                <span>Contact Faculty</span>
              </NavLink>
            </div>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              kicker="Ward Attendance %"
              value={child.overallPercentage}
              unit="%"
              label={`${child.totalPresent} Attended of ${child.totalConducted} Sessions`}
              status={{
                variant: isShortage ? 'critical' : 'safe',
                text: isShortage ? `Below ${child.minimumRequiredThreshold}%` : 'Satisfactory',
              }}
              icon={CalendarCheck}
            />
            <StatsCard
              kicker="Absences Logged"
              value={child.totalAbsent}
              label="Classes Missed This Term"
              sublabel="Includes Unexcused & Medical"
              icon={AlertTriangle}
            />
            <StatsCard
              kicker="Shortage Courses"
              value={child.subjectBreakdown.filter((s) => s.percentage < child.minimumRequiredThreshold).length}
              label={`Of ${child.subjectBreakdown.length} Enrolled Courses`}
              status={{
                variant: isShortage ? 'warning' : 'safe',
                text: isShortage ? 'Review Required' : 'On Track',
              }}
              icon={Users}
            />
            <StatsCard
              kicker="Weekly Report"
              value="Week 7"
              label="Semester Term Progress"
              sublabel="Digest Dispatched via SMS"
              icon={Clock}
            />
          </div>

          {/* Subject Breakdown & Recent Absences */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Subject Breakdown */}
            <div className="lg:col-span-8">
              <EditorialCard
                kicker="Academic Courses"
                title="Ward Subject Attendance Breakdown"
                subtitle="Detailed attendance percentages and course status"
              >
                <div className="overflow-x-auto -mx-5 -my-2">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                        <th className="py-2.5 px-4 font-semibold">Course</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Conducted</th>
                        <th className="py-2.5 px-3 font-semibold text-center">Attended</th>
                        <th className="py-2.5 px-3 font-semibold text-center">%</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Standing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF0EA]">
                      {child.subjectBreakdown.map((s) => (
                        <tr key={s.subjectId} className="hover:bg-[#FFFFFF]">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-ink">{s.subjectName}</div>
                            <div className="text-[11px] text-ink-muted font-mono">{s.subjectCode}</div>
                          </td>
                          <td className="py-3 px-3 text-center tabular-nums text-ink-muted">
                            {s.totalConducted}
                          </td>
                          <td className="py-3 px-3 text-center tabular-nums font-medium text-ink">
                            {s.presentCount}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span
                              className={`font-semibold tabular-nums ${
                                s.percentage < s.minThreshold ? 'text-[#A43E32]' : 'text-[#496653]'
                              }`}
                            >
                              {s.percentage}%
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Badge
                              variant={s.percentage < s.minThreshold ? 'critical' : 'safe'}
                              size="sm"
                              dot
                            >
                              {s.percentage < s.minThreshold ? 'Shortage' : 'Compliant'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </EditorialCard>
            </div>

            {/* Recent Absences Log */}
            <div className="lg:col-span-4">
              <EditorialCard
                kicker="Attendance Timeline"
                title="Recent Absences"
                subtitle="Most recent lectures missed by ward"
              >
                {child.recentAbsences.length === 0 ? (
                  <div className="py-8 text-center text-ink-muted">
                    <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#496653]" />
                    <p className="text-xs font-medium">No recent absences recorded</p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#EEF0EA] -my-2">
                    {child.recentAbsences.map((rec) => (
                      <div key={rec._id} className="py-2.5 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-ink">
                            {rec.subject?.name || 'Class Lecture'}
                          </p>
                          <Badge variant="critical" size="sm">
                            Absent
                          </Badge>
                        </div>
                        <p className="text-[11px] text-ink-muted font-mono">
                          {new Date(rec.date).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </EditorialCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ParentDashboard;
