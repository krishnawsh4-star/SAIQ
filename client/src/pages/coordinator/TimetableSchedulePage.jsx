import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Layers, Calendar, Clock, UserCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const TimetableSchedulePage = () => {
  const [slots, setSlots] = useState([]);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [loading, setLoading] = useState(true);
  const [faculty, setFaculty] = useState([]);
  const [substituteModalOpen, setSubstituteModalOpen] = useState(false);
  const [targetSlot, setTargetSlot] = useState(null);
  const [selectedSubId, setSelectedSubId] = useState('');
  const [remarks, setRemarks] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const loadData = async () => {
    try {
      setLoading(true);
      const [timeRes, facRes] = await Promise.all([
        api.get(`/coordinator/timetable?day=${selectedDay}`),
        api.get('/coordinator/faculty-availability'),
      ]);

      if (timeRes.success) setSlots(timeRes.slots || []);
      if (facRes.success) {
        setFaculty((facRes.faculty || []).filter((f) => f.availabilityStatus === 'available'));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedDay]);

  const handleAssignSubstitute = async (e) => {
    e.preventDefault();
    if (!targetSlot || !selectedSubId) return;

    try {
      setIsAssigning(true);
      const res = await api.post('/coordinator/assign-substitute', {
        slotId: targetSlot._id,
        substituteTeacherId: selectedSubId,
        remarks: remarks || 'Allocated by Academic Coordinator Desk',
      });

      if (res.success) {
        alert(res.message);
        setSubstituteModalOpen(false);
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Error assigning substitute');
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Curriculum Schedule Grid</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Institutional Timetable & Vacancy Monitor
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Five-day instructional schedule matrix. Detects unassigned lecture slots caused by absent faculty and enables instant substitute teacher reallocation.
          </p>
        </div>

        {/* Day of Week Selector */}
        <div className="flex border border-[#DDE1D8] rounded p-1 bg-[#EEF0EA]">
          {days.map((day) => (
            <button
              key={day}
              onClick={() => setSelectedDay(day)}
              className={`px-3 py-1.5 text-xs font-semibold rounded transition-colors ${
                selectedDay === day
                  ? 'bg-[#FFFFFF] text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {day}
            </button>
          ))}
        </div>
      </div>

      {/* Slots Table */}
      <EditorialCard
        kicker={`${selectedDay} Schedule Matrix`}
        title={`Classroom Allocations: ${selectedDay}`}
        subtitle="Tracking instructional coverage and vacant periods"
      >
        <div className="overflow-x-auto -mx-5 -my-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                <th className="py-2.5 px-4 font-semibold">Time Slot</th>
                <th className="py-2.5 px-4 font-semibold">Class & Section</th>
                <th className="py-2.5 px-4 font-semibold">Course & Topic</th>
                <th className="py-2.5 px-3 font-semibold text-center">Room</th>
                <th className="py-2.5 px-4 font-semibold">Assigned Faculty</th>
                <th className="py-2.5 px-4 font-semibold text-right">Coverage Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0EA]">
              {slots.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-ink-muted">
                    No lecture sessions scheduled for {selectedDay}.
                  </td>
                </tr>
              ) : (
                slots.map((s) => (
                  <tr key={s._id} className="hover:bg-[#FFFFFF]">
                    <td className="py-3 px-4 font-mono font-medium text-ink">{s.timeSlot}</td>

                    <td className="py-3 px-4 font-semibold text-ink">
                      {s.classId?.name} ({s.classId?.code})
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-ink">{s.subject?.name}</div>
                      <div className="text-[11px] text-ink-muted font-mono">{s.subject?.code}</div>
                    </td>

                    <td className="py-3 px-3 text-center font-mono text-ink-muted">{s.room}</td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-ink">{s.teacher?.name}</div>
                      {s.isSubstituteAssigned && (
                        <div className="text-[11px] text-[#9E6E2E] font-semibold">
                          Substitute: {s.substituteTeacher?.name}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      {s.requiresSubstitute ? (
                        <button
                          onClick={() => {
                            setTargetSlot(s);
                            setSelectedSubId(faculty[0]?.userId || '');
                            setRemarks('');
                            setSubstituteModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-[#A43E32] hover:bg-[#8E3328] text-white rounded text-[11px] font-semibold transition-colors"
                        >
                          Assign Substitute
                        </button>
                      ) : (
                        <Badge variant={s.isSubstituteAssigned ? 'warning' : 'safe'} size="sm" dot>
                          {s.isSubstituteAssigned ? 'Substitute Covered' : 'Faculty Present'}
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </EditorialCard>

      {/* Substitute Modal */}
      <Modal
        isOpen={substituteModalOpen}
        onClose={() => setSubstituteModalOpen(false)}
        title="Reassign Lecture to Substitute Faculty"
        kicker="Instructional Continuity"
      >
        <form onSubmit={handleAssignSubstitute} className="space-y-4">
          <div className="p-3 bg-[#EEF0EA] rounded text-xs space-y-1">
            <p>
              <strong>Course:</strong> {targetSlot?.subject?.name} ({targetSlot?.subject?.code})
            </p>
            <p>
              <strong>Timing:</strong> {targetSlot?.dayOfWeek} at {targetSlot?.timeSlot} (Room: {targetSlot?.room})
            </p>
            <p>
              <strong>Primary Faculty:</strong> {targetSlot?.teacher?.name}
            </p>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Select Available Faculty</label>
            <select
              value={selectedSubId}
              onChange={(e) => setSelectedSubId(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-semibold"
              required
            >
              <option value="">-- Choose Instructor --</option>
              {faculty.map((f) => (
                <option key={f.userId} value={f.userId}>
                  {f.name} ({f.department}) &bull; Available
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Curriculum Notes / Syllabus Target</label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Conduct Unit 3 Tutorial and Problem Set"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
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
              disabled={isAssigning}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              Confirm Reassignment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TimetableSchedulePage;
