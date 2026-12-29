import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { NavLink, useNavigate } from 'react-router-dom';
import StatsCard from '../../components/common/StatsCard';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import QRSessionDisplay from '../../components/qr/QRSessionDisplay';
import {
  QrCode,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  Layers,
} from 'lucide-react';

export const TeacherDashboard = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [activeSession, setActiveSession] = useState(null);
  const [classesList, setClassesList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [lectureTopic, setLectureTopic] = useState('');
  const [room, setRoom] = useState('Lecture Hall 101');
  const [isStartingSession, setIsStartingSession] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load classes, subjects, pending leaves
  const loadData = async () => {
    try {
      setLoading(true);
      const [structRes, leavesRes] = await Promise.all([
        api.get('/users/academic-structure'),
        api.get('/leaves?status=pending'),
      ]);
      if (structRes.success) {
        setClassesList(structRes.classes || []);
        setSubjectsList(structRes.subjects || []);
        if (structRes.classes.length > 0) setSelectedClass(structRes.classes[0]._id);
        if (structRes.subjects.length > 0) setSelectedSubject(structRes.subjects[0]._id);
      }
      if (leavesRes.success) {
        setPendingLeaves(leavesRes.leaves || []);
      }
    } catch (err) {
      console.error('Failed to load teacher dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStartSession = async (e) => {
    e.preventDefault();
    if (!selectedClass || !selectedSubject) return;

    try {
      setIsStartingSession(true);
      const res = await api.post('/attendance/session/start', {
        classId: selectedClass,
        subjectId: selectedSubject,
        lectureTopic: lectureTopic || 'Regular Lecture Session',
        room: room || 'Hall 101',
      });

      if (res.success) {
        setActiveSession(res.session);
      }
    } catch (err) {
      alert(err.message || 'Failed to start session');
    } finally {
      setIsStartingSession(false);
    }
  };

  const handleCloseSession = async () => {
    if (!activeSession) return;
    if (!window.confirm('Finalize and close this attendance session? Unchecked students will be marked absent.')) {
      return;
    }

    try {
      const res = await api.put(`/attendance/session/${activeSession._id}/close`);
      if (res.success) {
        alert('Attendance session closed successfully.');
        setActiveSession(null);
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Error closing session');
    }
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Faculty Management Suite &bull; Computer Science</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Faculty Portal: {user?.name}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Conduct dynamic QR attendance sessions, track shortages, and review academic leaves.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Badge variant="safe" size="md" dot>
            Status: Available
          </Badge>
          <NavLink
            to="/coordinator/availability"
            className="text-xs text-ink font-semibold underline hover:no-underline ml-2"
          >
            Change Status
          </NavLink>
        </div>
      </div>

      {/* Active Session Display if Running */}
      {activeSession ? (
        <QRSessionDisplay
          session={activeSession}
          onCloseSession={handleCloseSession}
          onSwitchToRoster={() => navigate('/attendance/mark')}
        />
      ) : null}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          kicker="Assigned Courses"
          value={profile?.assignedSubjects?.length || 2}
          label="Theory & Lab Sections"
          sublabel="B.Tech Computer Science"
          icon={BookOpen}
        />
        <StatsCard
          kicker="Pending Leaves"
          value={pendingLeaves.length}
          label="Student Requests Awaiting Review"
          status={{
            variant: pendingLeaves.length > 0 ? 'warning' : 'safe',
            text: pendingLeaves.length > 0 ? 'Action Needed' : 'Up to Date',
          }}
          icon={Clock}
        />
        <StatsCard
          kicker="Total Students"
          value="48"
          label="Enrolled in Assigned Classes"
          sublabel="Sections CS-5A & CS-5B"
          icon={Users}
        />
        <StatsCard
          kicker="Sessions This Month"
          value="24"
          label="Completed Lectures"
          sublabel="Attendance Records Finalized"
          icon={CheckCircle2}
        />
      </div>

      {/* Main Section: Start Attendance Session & Pending Leaves */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Start Attendance Session Form */}
        <div className="lg:col-span-7">
          <EditorialCard
            kicker="Classroom Interaction"
            title="Initiate Dynamic QR Attendance Session"
            subtitle="Project a high-security rotating QR code with cryptographic 20s token expiry"
          >
            <form onSubmit={handleStartSession} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="editorial-kicker block mb-1">Select Class / Section</label>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                    required
                  >
                    {classesList.map((c) => (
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
                    className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                    required
                  >
                    {subjectsList.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="editorial-kicker block mb-1">Lecture Topic / Unit</label>
                  <input
                    type="text"
                    value={lectureTopic}
                    onChange={(e) => setLectureTopic(e.target.value)}
                    placeholder="e.g. Graph Algorithms & Dijkstra"
                    className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
                  />
                </div>

                <div>
                  <label className="editorial-kicker block mb-1">Classroom / Hall</label>
                  <input
                    type="text"
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="e.g. Lecture Hall 101"
                    className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <p className="text-[11px] text-ink-muted">
                  Students scan via smartphone camera or enter the temporary 6-digit session PIN.
                </p>
                <button
                  type="submit"
                  disabled={isStartingSession}
                  className="px-5 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm transition-colors flex items-center space-x-2"
                >
                  <QrCode className="w-4 h-4 text-[#8B967A]" />
                  <span>{isStartingSession ? 'Generating Session...' : 'Launch QR Session'}</span>
                </button>
              </div>
            </form>
          </EditorialCard>
        </div>

        {/* Pending Leave Requests */}
        <div className="lg:col-span-5">
          <EditorialCard
            kicker="Workflow Action"
            title="Pending Leave Requests"
            subtitle="Review medical & academic leave applications"
            action={
              <NavLink
                to="/leaves"
                className="text-xs text-ink font-semibold flex items-center space-x-1 hover:underline"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavLink>
            }
          >
            {pendingLeaves.length === 0 ? (
              <div className="py-8 text-center text-ink-muted">
                <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#496653]" />
                <p className="text-xs font-medium">All leave requests reviewed</p>
                <p className="text-[11px] opacity-70">No pending student leaves awaiting approval.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#EEF0EA] -my-2">
                {pendingLeaves.slice(0, 3).map((leave) => (
                  <div key={leave._id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-ink">{leave.student?.name}</p>
                      <Badge variant="warning" size="sm">
                        {leave.reasonCategory}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-muted truncate">{leave.reasonDetails}</p>
                    <div className="flex items-center justify-between pt-1 text-[11px]">
                      <span className="text-ink-muted">
                        {new Date(leave.startDate).toLocaleDateString()} &ndash;{' '}
                        {new Date(leave.endDate).toLocaleDateString()} ({leave.totalDays}d)
                      </span>
                      <NavLink
                        to="/leaves"
                        className="text-xs font-semibold text-[#252A26] underline hover:no-underline"
                      >
                        Review Request
                      </NavLink>
                    </div>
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

export default TeacherDashboard;
