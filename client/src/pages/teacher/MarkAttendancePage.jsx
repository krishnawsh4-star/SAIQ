import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import QRSessionDisplay from '../../components/qr/QRSessionDisplay';
import {
  QrCode,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Search,
  Check,
  X,
} from 'lucide-react';

export const MarkAttendancePage = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [lectureTopic, setLectureTopic] = useState('');
  const [room, setRoom] = useState('Lecture Hall 101');
  const [activeSession, setActiveSession] = useState(null);
  const [roster, setRoster] = useState([]);
  const [mode, setMode] = useState('qr'); // 'qr' or 'roster'
  const [loading, setLoading] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [searchRoster, setSearchRoster] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/users/academic-structure');
      if (res.success) {
        setClasses(res.classes || []);
        setSubjects(res.subjects || []);
        if (res.classes.length > 0) setSelectedClass(res.classes[0]._id);
        if (res.subjects.length > 0) setSelectedSubject(res.subjects[0]._id);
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

  const handleStartSession = async (e) => {
    e.preventDefault();
    try {
      setIsStarting(true);
      const res = await api.post('/attendance/session/start', {
        classId: selectedClass,
        subjectId: selectedSubject,
        lectureTopic: lectureTopic || 'Classroom Lecture',
        room: room || 'Hall 101',
      });

      if (res.success) {
        setActiveSession(res.session);
        fetchRoster(res.session._id);
      }
    } catch (err) {
      alert(err.message || 'Error initiating session');
    } finally {
      setIsStarting(false);
    }
  };

  const fetchRoster = async (sessionId) => {
    try {
      const res = await api.get(`/attendance/session/${sessionId}/attendees`);
      if (res.success) {
        setRoster(res.roster || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleStatus = async (studentId, currentStatus) => {
    if (!activeSession) return;
    const nextStatus = currentStatus === 'present' ? 'absent' : 'present';

    try {
      const res = await api.post('/attendance/roster/mark', {
        sessionId: activeSession._id,
        studentId,
        status: nextStatus,
        remarks: `Manual roster check by ${user?.name}`,
      });

      if (res.success) {
        setRoster((prev) =>
          prev.map((r) =>
            r.studentId === studentId ? { ...r, status: nextStatus, method: 'manual_roster' } : r
          )
        );
      }
    } catch (err) {
      alert(err.message || 'Error updating student status');
    }
  };

  const handleCloseSession = async () => {
    if (!activeSession) return;
    if (!window.confirm('Finalize session? Unchecked students will be recorded as Absent.')) return;

    try {
      const res = await api.put(`/attendance/session/${activeSession._id}/close`);
      if (res.success) {
        alert('Attendance session successfully closed and committed to records.');
        setActiveSession(null);
        setRoster([]);
      }
    } catch (err) {
      alert(err.message || 'Error finalizing session');
    }
  };

  const filteredRoster = roster.filter((r) => {
    if (searchRoster) {
      const q = searchRoster.toLowerCase();
      return r.name.toLowerCase().includes(q) || r.rollNumber.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Real-Time Classroom Administration</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Conduct Attendance Session
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Launch dynamic QR code projection with rotating cryptographic tokens or manage attendance directly using the physical roster checklist.
          </p>
        </div>

        {activeSession && (
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setMode(mode === 'qr' ? 'roster' : 'qr')}
              className="px-3.5 py-2 bg-[#EEF0EA] hover:bg-[#E4E8DF] text-ink border border-[#DDE1D8] rounded text-xs font-semibold transition-colors"
            >
              {mode === 'qr' ? 'Switch to Roster Checklist' : 'Show Live QR Code'}
            </button>
            <button
              onClick={handleCloseSession}
              className="px-4 py-2 bg-[#A43E32] hover:bg-[#8E3328] text-white rounded text-xs font-semibold shadow-sm transition-colors"
            >
              Finalize & Close Session
            </button>
          </div>
        )}
      </div>

      {!activeSession ? (
        /* Session Start Configuration */
        <div className="max-w-2xl mx-auto">
          <EditorialCard
            kicker="Session Setup"
            title="Start New Class Attendance Session"
            subtitle="Select course parameters to generate dynamic session code"
          >
            <form onSubmit={handleStartSession} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="editorial-kicker block mb-1">Select Class / Section</label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink font-medium focus:outline-none focus:border-ink"
                    required
                  >
                    {classes.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="editorial-kicker block mb-1">Course / Subject</label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink font-medium focus:outline-none focus:border-ink"
                    required
                  >
                    {subjects.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="editorial-kicker block mb-1">Lecture Syllabus Topic</label>
                  <input
                    type="text"
                    value={lectureTopic}
                    onChange={(e) => setLectureTopic(e.target.value)}
                    placeholder="e.g. Relational Normalization & BCNF"
                    className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                  />
                </div>

                <div>
                  <label className="editorial-kicker block mb-1">Hall / Classroom</label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="e.g. Hall 101"
                    className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-[#DDE1D8] flex items-center justify-between">
                <p className="text-[11px] text-ink-muted">
                  Tokens rotate every 20 seconds to prevent proxy screenshot sharing.
                </p>
                <button
                  type="submit"
                  disabled={isStarting}
                  className="px-5 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors disabled:opacity-50"
                >
                  <QrCode className="w-4 h-4 text-[#8B967A]" />
                  <span>{isStarting ? 'Configuring Session...' : 'Launch Attendance Session'}</span>
                </button>
              </div>
            </form>
          </EditorialCard>
        </div>
      ) : mode === 'qr' ? (
        /* Live QR View */
        <QRSessionDisplay
          session={activeSession}
          onCloseSession={handleCloseSession}
          onSwitchToRoster={() => {
            fetchRoster(activeSession._id);
            setMode('roster');
          }}
        />
      ) : (
        /* Manual Roster View */
        <EditorialCard
          kicker="Physical Roster Mode"
          title={`Active Session Roster: ${activeSession.subject}`}
          subtitle="Toggle student presence manually for students with camera or connectivity constraints"
        >
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#DDE1D8]">
              <div className="flex items-center space-x-2 flex-1 max-w-sm">
                <Search className="w-4 h-4 text-ink-muted" />
                <input
                  type="text"
                  value={searchRoster}
                  onChange={(e) => setSearchRoster(e.target.value)}
                  placeholder="Filter student by name or roll number..."
                  className="w-full text-xs py-1.5 px-2 bg-transparent text-ink placeholder:text-ink-faint focus:outline-none font-medium"
                />
              </div>

              <div className="flex items-center space-x-3 text-xs">
                <span className="text-[#496653] font-semibold">
                  {roster.filter((r) => r.status === 'present').length} Present
                </span>
                <span className="text-ink-muted">&bull;</span>
                <span className="text-[#A43E32] font-semibold">
                  {roster.filter((r) => r.status === 'absent').length} Absent
                </span>
              </div>
            </div>

            <div className="overflow-x-auto -mx-5 -my-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                    <th className="py-2.5 px-4 font-semibold">Student Name</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Roll Number</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Check-In Method</th>
                    <th className="py-2.5 px-3 font-semibold text-center">Current Status</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Toggle Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF0EA]">
                  {filteredRoster.map((sp) => (
                    <tr key={sp.studentId} className="hover:bg-[#FFFFFF]">
                      <td className="py-3 px-4 font-semibold text-ink">{sp.name}</td>
                      <td className="py-3 px-3 text-center font-mono text-ink-muted">
                        {sp.rollNumber}
                      </td>
                      <td className="py-3 px-3 text-center uppercase font-mono text-[10px] text-ink-muted">
                        {sp.method ? sp.method.replace('_', ' ') : 'AWAITING'}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <Badge variant={sp.status === 'present' ? 'safe' : 'critical'} size="sm" dot>
                          {sp.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => handleToggleStatus(sp.studentId, sp.status)}
                          className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                            sp.status === 'present'
                              ? 'bg-[#F8ECEB] hover:bg-[#F2D7D4] text-[#A43E32]'
                              : 'bg-[#EEF3EE] hover:bg-[#DCEAE1] text-[#496653]'
                          }`}
                        >
                          {sp.status === 'present' ? 'Mark Absent' : 'Mark Present'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </EditorialCard>
      )}
    </div>
  );
};

export default MarkAttendancePage;
