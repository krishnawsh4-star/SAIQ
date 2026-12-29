import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { CalendarCheck, Filter, Search, Clock, CheckCircle2, XCircle } from 'lucide-react';

export const MyAttendancePage = () => {
  const [records, setRecords] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/attendance/my-records');
      if (res.success) {
        setRecords(res.records || []);
        // Extract unique subjects
        const subMap = {};
        res.records.forEach((r) => {
          if (r.subject) subMap[r.subject._id] = r.subject.name;
        });
        setSubjects(Object.entries(subMap).map(([id, name]) => ({ id, name })));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRecords = records.filter((r) => {
    if (selectedSubject && r.subject?._id !== selectedSubject) return false;
    if (selectedStatus && r.status !== selectedStatus) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Comprehensive Academic Log</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            My Attendance Record Ledger
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Complete historical audit of every class session, timestamp, and verification mechanism.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Subject Filter */}
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="text-xs py-1.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs py-1.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="excused_leave">Excused Leave</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <EditorialCard
        kicker="Session Records"
        title="Classroom Attendance Chronology"
        subtitle={`Displaying ${filteredRecords.length} records`}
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
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-ink-muted">
                    No attendance records match the current filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr key={r._id} className="hover:bg-[#FFFFFF] transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink">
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
                      <div className="text-[11px] text-ink-muted truncate max-w-xs">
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

                    <td className="py-3 px-3 text-center text-[11px] font-mono text-ink-muted uppercase">
                      {r.verificationMethod?.replace('_', ' ') || 'SYSTEM'}
                    </td>

                    <td className="py-3 px-4 text-right text-[11px] text-ink-muted italic">
                      {r.remarks || 'Standard Log'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </EditorialCard>
    </div>
  );
};

export default MyAttendancePage;
