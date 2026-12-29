import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import { BarChart3, Users, AlertTriangle, TrendingUp, BookOpen, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';

export const TeacherAnalyticsPage = () => {
  const [classes, setClasses] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const res = await api.get('/users/academic-structure');
      if (res.success && res.classes.length > 0) {
        setClasses(res.classes);
        setSelectedClassId(res.classes[0]._id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const loadClassAnalytics = async (classId) => {
    try {
      const res = await api.get(`/analytics/class/${classId}`);
      if (res.success) {
        setAnalytics(res);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedClassId) {
      loadClassAnalytics(selectedClassId);
    }
  }, [selectedClassId]);

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Compiling Class Cohort Analytics...
        </p>
      </div>
    );
  }

  const students = analytics?.students || [];
  const distribution = analytics?.distribution || [];
  const classAvg = analytics?.classAverage || 0;
  const minThreshold = analytics?.minThreshold || 75;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Faculty Course Analytics Bureau</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Class Attendance Analytics & Shortage Distribution
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Cohort-wide attendance distributions, average attendance velocity, and early warning registers for students requiring intervention.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <span className="editorial-kicker">Cohort:</span>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none font-semibold"
          >
            {classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          kicker="Class Average"
          value={classAvg}
          unit="%"
          label="Aggregate Attendance"
          status={{
            variant: classAvg >= minThreshold ? 'safe' : 'warning',
            text: classAvg >= minThreshold ? 'Above Standard' : 'Below Standard',
          }}
          icon={BarChart3}
        />
        <StatsCard
          kicker="Enrolled Students"
          value={analytics?.totalStudents || 0}
          label="Cohort Membership"
          sublabel="Registered in Section"
          icon={Users}
        />
        <StatsCard
          kicker="Shortage Alert Count"
          value={analytics?.shortageCount || 0}
          label="Students Below 75% Threshold"
          status={{
            variant: analytics?.shortageCount > 0 ? 'critical' : 'safe',
            text: analytics?.shortageCount > 0 ? 'Requires Counseling' : 'All Clear',
          }}
          icon={AlertTriangle}
        />
        <StatsCard
          kicker="Policy Standard"
          value={minThreshold}
          unit="%"
          label="Minimum Required"
          sublabel="Institution Examination Standard"
          icon={BookOpen}
        />
      </div>

      {/* Distribution Chart & Students Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Tier Distribution Chart */}
        <div className="lg:col-span-5">
          <EditorialCard
            kicker="Cohort Stratification"
            title="Attendance Tier Distribution"
            subtitle="Student distribution across performance bands"
          >
            <div className="h-56 w-full mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={distribution} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#747B73' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#747B73' }} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-[#FFFFFF] border border-[#DDE1D8] p-2 rounded shadow text-xs">
                            <p className="font-semibold text-ink">{payload[0].payload.label}</p>
                            <p className="text-ink-muted">
                              Students: <strong className="text-ink">{payload[0].value}</strong>
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                    {distribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-4 pt-3 border-t border-[#EEF0EA] space-y-1.5 text-xs text-ink-muted">
              {distribution.map((d, i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="flex items-center space-x-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                    <span>{d.label}</span>
                  </span>
                  <span className="font-mono font-bold text-ink">{d.count} Students</span>
                </div>
              ))}
            </div>
          </EditorialCard>
        </div>

        {/* Individual Student Roster & Standings */}
        <div className="lg:col-span-7">
          <EditorialCard
            kicker="Cohort Roster"
            title="Student Attendance Standings"
            subtitle="Current attendance percentages and shortage flags"
          >
            <div className="overflow-x-auto -mx-5 -my-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                    <th className="py-2.5 px-4 font-semibold">Student</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Conducted</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Attended</th>
                    <th className="py-2.5 px-3 font-semibold text-center">%</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0EA]">
                  {students.map((sp) => (
                    <tr key={sp.studentId} className="hover:bg-[#FFFFFF]">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-ink">{sp.name}</div>
                        <div className="text-[11px] text-ink-muted font-mono">{sp.rollNumber}</div>
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums text-ink-muted">{sp.total}</td>
                      <td className="py-3 px-3 text-center tabular-nums font-medium text-ink">
                        {sp.present}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`font-semibold tabular-nums ${
                            sp.percentage < minThreshold ? 'text-[#A43E32]' : 'text-[#496653]'
                          }`}
                        >
                          {sp.percentage}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Badge variant={sp.percentage < minThreshold ? 'critical' : 'safe'} size="sm" dot>
                          {sp.percentage < minThreshold ? 'Shortage' : 'Safe'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </EditorialCard>
        </div>
      </div>
    </div>
  );
};

export default TeacherAnalyticsPage;
