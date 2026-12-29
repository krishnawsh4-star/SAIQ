import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { Clock, UserCheck, AlertTriangle, Layers, Calendar, CheckCircle2 } from 'lucide-react';

export const TeacherAvailabilityPage = () => {
  const { user } = useAuth();
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('available');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  const isTeacher = user?.role === 'teacher';

  const loadFaculty = async () => {
    try {
      setLoading(true);
      const res = await api.get('/coordinator/faculty-availability');
      if (res.success) {
        setFaculty(res.faculty || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFaculty();
  }, []);

  const handleUpdateMyStatus = async (e) => {
    e.preventDefault();
    try {
      setIsUpdating(true);
      const res = await api.put('/coordinator/my-availability', {
        status: newStatus,
        remarks: statusRemarks,
      });

      if (res.success) {
        alert(res.message);
        setStatusModalOpen(false);
        loadFaculty();
      }
    } catch (err) {
      alert(err.message || 'Error updating status');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Faculty Duty Roster & Operational Readiness</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Teacher Availability & Substitute Management
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Live departmental roster of instructional availability. Absent faculty dynamically trigger lecture vacancy notices and substitute reallocation workflows.
          </p>
        </div>

        {isTeacher && (
          <button
            onClick={() => setStatusModalOpen(true)}
            className="px-4 py-2 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors"
          >
            <Clock className="w-4 h-4 text-[#8B967A]" />
            <span>Update My Duty Status</span>
          </button>
        )}
      </div>

      {/* Faculty Availability Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {faculty.map((f) => (
          <div
            key={f.profileId}
            className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-5 flex flex-col justify-between shadow-sm hover:border-[#8B967A] transition-all space-y-4"
          >
            <div>
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-[#252A26] text-canvas font-serif flex items-center justify-center font-bold text-sm flex-shrink-0">
                    {f.name?.charAt(0) || 'F'}
                  </div>
                  <div>
                    <h3 className="font-serif text-lg text-ink font-normal">{f.name}</h3>
                    <p className="text-[11px] text-ink-muted">{f.department}</p>
                  </div>
                </div>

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
              </div>

              <div className="mt-4 pt-3 border-t border-[#EEF0EA] space-y-1.5 text-xs">
                <p className="text-ink-muted">
                  Faculty ID: <span className="font-mono font-medium text-ink">{f.facultyId}</span>
                </p>
                <p className="text-ink-muted">
                  Cabin / Office: <span className="font-medium text-ink">{f.cabinNumber}</span>
                </p>
                <p className="text-ink-muted">
                  Office Hours: <span className="font-medium text-ink">{f.officeHours}</span>
                </p>
                {f.statusRemarks && (
                  <p className="text-[11px] text-[#9E6E2E] bg-[#F9F5EC] p-2 rounded border border-[#EBDCB9] mt-2 italic">
                    Note: "{f.statusRemarks}"
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-[#DDE1D8] flex items-center justify-between text-[11px] text-ink-muted">
              <span>{f.subjects?.length || 0} Assigned Courses</span>
              <span className="font-mono">{f.phone || 'Extension 401'}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Teacher Update Status Modal */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => setStatusModalOpen(false)}
        title="Update Personal Duty Availability"
        kicker="Instructional Roster"
      >
        <form onSubmit={handleUpdateMyStatus} className="space-y-4">
          <div>
            <label className="editorial-kicker block mb-1">Availability Status</label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-semibold"
            >
              <option value="available">Available (On Campus & Conducting Lectures)</option>
              <option value="busy">Busy / In Departmental Meeting</option>
              <option value="on_leave">On Leave (Requires Class Substitute Allocation)</option>
              <option value="unavailable">Temporarily Unavailable</option>
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Status Remarks / Reason</label>
            <input
              type="text"
              value={statusRemarks}
              onChange={(e) => setStatusRemarks(e.target.value)}
              placeholder="e.g. Attending Academic Senate Council meeting until 14:00"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setStatusModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUpdating}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              Update Availability
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TeacherAvailabilityPage;
