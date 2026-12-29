import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { CalendarCheck, Calendar, BookOpen, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const ChildAttendancePage = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChildIndex, setSelectedChildIndex] = useState(0);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/parent/children');
      if (res.success && res.children.length > 0) {
        setChildren(res.children);
        // Load first child's attendance records
        fetchChildRecords(res.children[0].studentId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchChildRecords = async (studentId) => {
    try {
      const res = await api.get(`/attendance/my-records?studentId=${studentId}`);
      if (res.success) {
        setRecords(res.records || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSelectChild = (idx) => {
    setSelectedChildIndex(idx);
    if (children[idx]) {
      fetchChildRecords(children[idx].studentId);
    }
  };

  const currentChild = children[selectedChildIndex];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Guardian Oversight & Daily Attendance Ledger</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Child's Daily Attendance History
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Detailed session-by-session chronicle of lectures attended, absences recorded, and official verification timestamps.
          </p>
        </div>

        {children.length > 1 && (
          <div className="flex items-center space-x-2">
            <span className="editorial-kicker">Ward:</span>
            <select
              value={selectedChildIndex}
              onChange={(e) => handleSelectChild(Number(e.target.value))}
              className="text-xs py-1.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none font-semibold"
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

      {currentChild && (
        <div className="space-y-6">
          {/* Child Stat Summary */}
          <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="editorial-kicker">Linked Ward Profile</span>
              <h3 className="font-serif text-xl text-ink font-normal mt-0.5">{currentChild.name}</h3>
              <p className="text-xs text-ink-muted">
                Roll No: <span className="font-mono font-medium text-ink">{currentChild.rollNumber}</span> &bull; Class:{' '}
                <span className="font-medium text-ink">{currentChild.className}</span>
              </p>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="editorial-kicker text-[10px]">Aggregate Attendance</p>
                <p
                  className={`font-serif text-2xl font-bold tabular-nums ${
                    currentChild.overallPercentage < currentChild.minimumRequiredThreshold
                      ? 'text-[#A43E32]'
                      : 'text-[#496653]'
                  }`}
                >
                  {currentChild.overallPercentage}%
                </p>
              </div>
              <Badge
                variant={
                  currentChild.overallPercentage < currentChild.minimumRequiredThreshold
                    ? 'critical'
                    : 'safe'
                }
                size="sm"
                dot
              >
                {currentChild.overallPercentage < currentChild.minimumRequiredThreshold
                  ? 'Attendance Shortage'
                  : 'Meets Criteria'}
              </Badge>
            </div>
          </div>

          {/* Session Ledger Table */}
          <EditorialCard
            kicker="Session Journal"
            title="Class Attendance Chronology"
            subtitle={`Showing recorded lecture sessions for ${currentChild.name}`}
          >
            <div className="overflow-x-auto -mx-5 -my-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                    <th className="py-2.5 px-4 font-semibold">Date & Time</th>
                    <th className="py-2.5 px-4 font-semibold">Course & Topic</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Verification Method</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0EA]">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-ink-muted">
                        No attendance records logged for this student.
                      </td>
                    </tr>
                  ) : (
                    records.map((r) => (
                      <tr key={r._id} className="hover:bg-[#FFFFFF]">
                        <td className="py-3 px-4 font-medium text-ink">
                          <div>
                            {new Date(r.date).toLocaleDateString('en-US', {
                              weekday: 'short',
                              month: 'short',
                              day: 'numeric',
                            })}
                          </div>
                          <div className="text-[11px] text-ink-muted font-mono">
                            {new Date(r.markedAt || r.date).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-ink">{r.subject?.name}</div>
                          <div className="text-[11px] text-ink-muted">
                            {r.session?.lectureTopic || 'Standard Lecture Session'}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-center">
                          <Badge
                            variant={
                              r.status === 'present'
                                ? 'safe'
                                : r.status === 'excused_leave'
                                ? 'info'
                                : 'critical'
                            }
                            size="sm"
                            dot
                          >
                            {r.status.replace('_', ' ')}
                          </Badge>
                        </td>

                        <td className="py-3 px-3 text-center uppercase font-mono text-[10px] text-ink-muted">
                          {r.verificationMethod?.replace('_', ' ') || 'SYSTEM'}
                        </td>

                        <td className="py-3 px-4 text-right text-[11px] text-ink-muted italic">
                          {r.remarks || 'Standard verified attendance'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </EditorialCard>
        </div>
      )}
    </div>
  );
};

export default ChildAttendancePage;
