import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { NavLink } from 'react-router-dom';
import StatsCard from '../../components/common/StatsCard';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import {
  Clock,
  UserCheck,
  AlertOctagon,
  Calendar,
  Send,
  ArrowRight,
  CheckCircle2,
  Layers,
  Megaphone,
} from 'lucide-react';

export const CoordinatorDashboard = () => {
  const { user } = useAuth();
  const [facultyList, setFacultyList] = useState([]);
  const [timetableSlots, setTimetableSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [substituteModalOpen, setSubstituteModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedSubstituteId, setSelectedSubstituteId] = useState('');
  const [substituteRemarks, setSubstituteRemarks] = useState('');
  const [announcementForm, setAnnouncementForm] = useState({
    title: '',
    message: '',
    targetRole: 'all',
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [facRes, timeRes] = await Promise.all([
        api.get('/coordinator/faculty-availability'),
        api.get('/coordinator/timetable'),
      ]);

      if (facRes.success) setFacultyList(facRes.faculty || []);
      if (timeRes.success) setTimetableSlots(timeRes.slots || []);
    } catch (err) {
      console.error('Failed to load coordinator data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAssignSubstitute = async (e) => {
    e.preventDefault();
    if (!selectedSlot || !selectedSubstituteId) return;

    try {
      const res = await api.post('/coordinator/assign-substitute', {
        slotId: selectedSlot._id,
        substituteTeacherId: selectedSubstituteId,
        remarks: substituteRemarks || 'Allocated by Academic Coordinator',
      });

      if (res.success) {
        alert(res.message);
        setSubstituteModalOpen(false);
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Error assigning substitute');
    }
  };

  const handleBroadcastAnnouncement = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/coordinator/announcement', announcementForm);
      if (res.success) {
        alert(res.message);
        setAnnouncementModalOpen(false);
        setAnnouncementForm({ title: '', message: '', targetRole: 'all' });
      }
    } catch (err) {
      alert(err.message || 'Error publishing announcement');
    }
  };

  const availableTeachers = facultyList.filter((f) => f.availabilityStatus === 'available');
  const absentTeachers = facultyList.filter(
    (f) => f.availabilityStatus === 'on_leave' || f.availabilityStatus === 'unavailable'
  );

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Academic Operations &bull; Staff Scheduling Bureau</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Academic Coordinator Portal: {user?.name}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Faculty availability monitoring, lecture vacancies, substitute allocation, and schedule bulletins.
          </p>
        </div>

        <button
          onClick={() => setAnnouncementModalOpen(true)}
          className="px-4 py-2 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors"
        >
          <Megaphone className="w-4 h-4 text-[#8B967A]" />
          <span>Broadcast Notice</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          kicker="Faculty On Duty"
          value={availableTeachers.length}
          label="Present & Available Faculty"
          sublabel="Actively conducting scheduled courses"
          status={{ variant: 'safe', text: 'Nominal Operations' }}
          icon={UserCheck}
        />
        <StatsCard
          kicker="Absent Faculty"
          value={absentTeachers.length}
          label="On Leave or Unavailable"
          status={{
            variant: absentTeachers.length > 0 ? 'warning' : 'safe',
            text: absentTeachers.length > 0 ? 'Substitutes Needed' : 'No Leaves',
          }}
          icon={Clock}
        />
        <StatsCard
          kicker="Scheduled Lectures"
          value={timetableSlots.length}
          label="Slots Across Timetable"
          sublabel="Five-day instructional grid"
          icon={Calendar}
        />
        <StatsCard
          kicker="Substitutes Assigned"
          value={timetableSlots.filter((s) => s.isSubstituteAssigned).length}
          label="Covered Lecture Vacancies"
          sublabel="Reassignments dispatched"
          icon={Layers}
        />
      </div>

      {/* Faculty Availability Grid & Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Faculty Availability Roster */}
        <div className="lg:col-span-6">
          <EditorialCard
            kicker="Faculty Roster"
            title="Real-Time Faculty Availability Status"
            subtitle="Departmental instructors and office check-in states"
            action={
              <NavLink
                to="/coordinator/availability"
                className="text-xs text-ink font-semibold flex items-center space-x-1 hover:underline"
              >
                <span>Full Roster</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </NavLink>
            }
          >
            <div className="divide-y divide-[#EEF0EA] -my-2">
              {facultyList.map((f) => (
                <div key={f.profileId} className="py-3 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-full bg-[#252A26] text-canvas font-serif flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {f.name?.charAt(0) || 'F'}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-ink">{f.name}</p>
                      <p className="text-[11px] text-ink-muted">
                        {f.designation} &bull; <span className="font-mono">{f.facultyId}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <Badge
                      variant={
                        f.availabilityStatus === 'available'
                          ? 'safe'
                          : f.availabilityStatus === 'on_leave'
                          ? 'critical'
                          : 'warning'
                      }
                      size="sm"
                      dot
                    >
                      {f.availabilityStatus.replace('_', ' ')}
                    </Badge>
                    <p className="text-[10px] text-ink-muted mt-0.5">{f.cabinNumber}</p>
                  </div>
                </div>
              ))}
            </div>
          </EditorialCard>
        </div>

        {/* Schedule & Vacancy Management */}
        <div className="lg:col-span-6">
          <EditorialCard
            kicker="Instructional Continuity"
            title="Today's Timetable & Substitute Allocations"
            subtitle="Identify uncovered lecture slots and assign substitutes"
          >
            <div className="space-y-3">
              {timetableSlots.slice(0, 5).map((slot) => (
                <div
                  key={slot._id}
                  className={`p-3 rounded border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                    slot.requiresSubstitute
                      ? 'bg-[#F8ECEB] border-[#E8C5C1]'
                      : slot.isSubstituteAssigned
                      ? 'bg-[#F9F5EC] border-[#EBDCB9]'
                      : 'bg-[#FFFFFF] border-[#DDE1D8]'
                  }`}
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold text-ink">{slot.subject?.name}</span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        ({slot.subject?.code})
                      </span>
                    </div>
                    <p className="text-[11px] text-ink-muted mt-0.5">
                      {slot.dayOfWeek} &bull; {slot.timeSlot} &bull; Room: {slot.room}
                    </p>
                    <p className="text-[11px] mt-0.5">
                      Teacher: <span className="font-medium text-ink">{slot.teacher?.name}</span>
                      {slot.isSubstituteAssigned && (
                        <span className="text-[#9E6E2E] font-medium ml-2">
                          (Substitute: {slot.substituteTeacher?.name})
                        </span>
                      )}
                    </p>
                  </div>

                  <div>
                    {slot.requiresSubstitute ? (
                      <button
                        onClick={() => {
                          setSelectedSlot(slot);
                          setSubstituteModalOpen(true);
                        }}
                        className="px-2.5 py-1.5 bg-[#A43E32] text-white rounded text-[11px] font-semibold hover:bg-[#8E3328] transition-colors"
                      >
                        Assign Substitute
                      </button>
                    ) : (
                      <Badge variant={slot.isSubstituteAssigned ? 'warning' : 'safe'} size="sm">
                        {slot.isSubstituteAssigned ? 'Substitute Active' : 'Regular Class'}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </EditorialCard>
        </div>
      </div>

      {/* Substitute Allocation Modal */}
      <Modal
        isOpen={substituteModalOpen}
        onClose={() => setSubstituteModalOpen(false)}
        title="Allocate Substitute Faculty"
        kicker="Academic Operations"
      >
        <form onSubmit={handleAssignSubstitute} className="space-y-4">
          <div className="p-3 bg-[#EEF0EA] rounded text-xs space-y-1">
            <p>
              <strong>Class:</strong> {selectedSlot?.subject?.name} ({selectedSlot?.subject?.code})
            </p>
            <p>
              <strong>Slot:</strong> {selectedSlot?.dayOfWeek} at {selectedSlot?.timeSlot}
            </p>
            <p>
              <strong>Primary Faculty:</strong> {selectedSlot?.teacher?.name}
            </p>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Select Available Faculty</label>
            <select
              value={selectedSubstituteId}
              onChange={(e) => setSelectedSubstituteId(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              required
            >
              <option value="">-- Choose Faculty Member --</option>
              {availableTeachers.map((f) => (
                <option key={f.userId} value={f.userId}>
                  {f.name} ({f.department}) - Available
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Remarks / Syllabus Coverage</label>
            <input
              type="text"
              value={substituteRemarks}
              onChange={(e) => setSubstituteRemarks(e.target.value)}
              placeholder="e.g. Conduct Unit 3 Tutorial and Problem Solving"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setSubstituteModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90"
            >
              Confirm Substitute
            </button>
          </div>
        </form>
      </Modal>

      {/* Broadcast Announcement Modal */}
      <Modal
        isOpen={announcementModalOpen}
        onClose={() => setAnnouncementModalOpen(false)}
        title="Broadcast Campus Academic Notice"
        kicker="Official Announcement Desk"
      >
        <form onSubmit={handleBroadcastAnnouncement} className="space-y-4">
          <div>
            <label className="editorial-kicker block mb-1">Notice Headline</label>
            <input
              type="text"
              value={announcementForm.title}
              onChange={(e) => setAnnouncementForm({ ...announcementForm, title: e.target.value })}
              placeholder="e.g. Revised Examination Hall Seating & Schedule"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
              required
            />
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Target Audience</label>
            <select
              value={announcementForm.targetRole}
              onChange={(e) =>
                setAnnouncementForm({ ...announcementForm, targetRole: e.target.value })
              }
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
            >
              <option value="all">Entire Institution (Students, Teachers, Parents)</option>
              <option value="student">Students Only</option>
              <option value="teacher">Faculty Only</option>
              <option value="parent">Parents & Guardians</option>
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Official Circular Text</label>
            <textarea
              rows={4}
              value={announcementForm.message}
              onChange={(e) =>
                setAnnouncementForm({ ...announcementForm, message: e.target.value })
              }
              placeholder="Enter bulletin text..."
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
              required
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setAnnouncementModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 flex items-center space-x-1.5"
            >
              <Send className="w-3.5 h-3.5 text-[#8B967A]" />
              <span>Broadcast Bulletin</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default CoordinatorDashboard;
