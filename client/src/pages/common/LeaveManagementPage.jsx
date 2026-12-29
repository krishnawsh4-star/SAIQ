import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { FileText, Plus, CheckCircle2, XCircle, Clock, Calendar, Check, X } from 'lucide-react';

export const LeaveManagementPage = () => {
  const { user } = useAuth();
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [targetLeave, setTargetLeave] = useState(null);
  const [reviewStatus, setReviewStatus] = useState('approved');
  const [reviewRemarks, setReviewRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Apply Form State
  const [formData, setFormData] = useState({
    startDate: '',
    endDate: '',
    totalDays: 1,
    reasonCategory: 'medical',
    reasonDetails: '',
    documentUrl: '',
  });

  const isStudent = user?.role === 'student';

  const loadLeaves = async () => {
    try {
      setLoading(true);
      const endpoint = isStudent ? '/leaves/my' : '/leaves';
      const res = await api.get(endpoint);
      if (res.success) {
        setLeaves(res.leaves || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, [user]);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const res = await api.post('/leaves/apply', formData);
      if (res.success) {
        alert(res.message);
        setApplyModalOpen(false);
        setFormData({
          startDate: '',
          endDate: '',
          totalDays: 1,
          reasonCategory: 'medical',
          reasonDetails: '',
          documentUrl: '',
        });
        loadLeaves();
      }
    } catch (err) {
      alert(err.message || 'Error submitting application');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    if (!targetLeave) return;

    try {
      setIsSubmitting(true);
      const res = await api.put(`/leaves/${targetLeave._id}/review`, {
        status: reviewStatus,
        reviewRemarks,
      });

      if (res.success) {
        alert(res.message);
        setReviewModalOpen(false);
        loadLeaves();
      }
    } catch (err) {
      alert(err.message || 'Error reviewing leave application');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Absence Authorization & Policy Compliance</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Online Leave Management
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Formal submission and verification of medical, academic, and personal leaves. Approved leaves are recorded as excused absences under institutional regulations.
          </p>
        </div>

        {isStudent && (
          <button
            onClick={() => setApplyModalOpen(true)}
            className="px-4 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#8B967A]" />
            <span>Apply for Leave</span>
          </button>
        )}
      </div>

      {/* Leaves Ledger */}
      <EditorialCard
        kicker="Application Ledger"
        title={isStudent ? 'My Leave Applications' : 'Institution Leave Applications'}
        subtitle={`Displaying ${leaves.length} records`}
      >
        <div className="overflow-x-auto -mx-5 -my-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                <th className="py-2.5 px-4 font-semibold">Student</th>
                <th className="py-2.5 px-4 font-semibold">Dates & Duration</th>
                <th className="py-2.5 px-3 font-semibold text-center">Category</th>
                <th className="py-2.5 px-4 font-semibold">Reason & Justification</th>
                <th className="py-2.5 px-3 font-semibold text-center">Status</th>
                <th className="py-2.5 px-4 font-semibold text-right">Action / Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0EA]">
              {leaves.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-ink-muted">
                    No leave applications on record.
                  </td>
                </tr>
              ) : (
                leaves.map((leave) => (
                  <tr key={leave._id} className="hover:bg-[#FFFFFF]">
                    <td className="py-3 px-4 font-semibold text-ink">
                      {leave.student?.name || user?.name}
                      {leave.studentRollNumber && (
                        <div className="text-[11px] text-ink-muted font-mono font-normal">
                          {leave.studentRollNumber}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-ink">
                        {new Date(leave.startDate).toLocaleDateString()} &ndash;{' '}
                        {new Date(leave.endDate).toLocaleDateString()}
                      </div>
                      <div className="text-[11px] text-ink-muted font-mono">{leave.totalDays} Day(s)</div>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <Badge variant="neutral" size="sm">
                        {leave.reasonCategory.replace('_', ' ')}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-ink-muted max-w-xs truncate">
                      {leave.reasonDetails}
                    </td>

                    <td className="py-3 px-3 text-center">
                      <Badge
                        variant={
                          leave.status === 'approved'
                            ? 'safe'
                            : leave.status === 'rejected'
                            ? 'critical'
                            : 'warning'
                        }
                        size="sm"
                        dot
                      >
                        {leave.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right">
                      {!isStudent && leave.status === 'pending' ? (
                        <button
                          onClick={() => {
                            setTargetLeave(leave);
                            setReviewStatus('approved');
                            setReviewRemarks('');
                            setReviewModalOpen(true);
                          }}
                          className="px-2.5 py-1 bg-[#252A26] text-canvas rounded text-[11px] font-semibold hover:bg-ink/90 transition-colors"
                        >
                          Review & Decide
                        </button>
                      ) : (
                        <div className="text-[11px] text-ink-muted italic">
                          {leave.reviewRemarks || 'No remarks recorded'}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </EditorialCard>

      {/* Student Apply Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title="Submit Leave Application"
        kicker="Official Academic Request"
      >
        <form onSubmit={handleApply} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="editorial-kicker block mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                required
              />
            </div>

            <div>
              <label className="editorial-kicker block mb-1">End Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="editorial-kicker block mb-1">Total Days</label>
              <input
                type="number"
                min="1"
                value={formData.totalDays}
                onChange={(e) => setFormData({ ...formData, totalDays: Number(e.target.value) })}
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium tabular-nums"
                required
              />
            </div>

            <div>
              <label className="editorial-kicker block mb-1">Reason Category</label>
              <select
                value={formData.reasonCategory}
                onChange={(e) => setFormData({ ...formData, reasonCategory: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              >
                <option value="medical">Medical / Health Issue</option>
                <option value="academic_event">Official College Academic Event</option>
                <option value="personal">Personal / Family Obligation</option>
                <option value="emergency">Family Emergency</option>
              </select>
            </div>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Detailed Explanation</label>
            <textarea
              rows={3}
              value={formData.reasonDetails}
              onChange={(e) => setFormData({ ...formData, reasonDetails: e.target.value })}
              placeholder="Provide context and rationale for leave request..."
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
              required
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setApplyModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              Submit Application
            </button>
          </div>
        </form>
      </Modal>

      {/* Faculty Review Modal */}
      <Modal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        title="Review Leave Application"
        kicker="Deanery / Faculty Authorization"
      >
        <form onSubmit={handleReview} className="space-y-4">
          <div className="p-3 bg-[#EEF0EA] rounded text-xs space-y-1">
            <p>
              <strong>Student:</strong> {targetLeave?.student?.name}
            </p>
            <p>
              <strong>Duration:</strong> {new Date(targetLeave?.startDate || 0).toLocaleDateString()}{' '}
              &ndash; {new Date(targetLeave?.endDate || 0).toLocaleDateString()} ({targetLeave?.totalDays}{' '}
              days)
            </p>
            <p>
              <strong>Reason:</strong> {targetLeave?.reasonDetails}
            </p>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Decision</label>
            <select
              value={reviewStatus}
              onChange={(e) => setReviewStatus(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-semibold"
            >
              <option value="approved">Approve Application (Mark as Excused Leave)</option>
              <option value="rejected">Reject Application</option>
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Faculty Remarks</label>
            <input
              type="text"
              value={reviewRemarks}
              onChange={(e) => setReviewRemarks(e.target.value)}
              placeholder="e.g. Approved per valid medical certificate submission"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              Submit Decision
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default LeaveManagementPage;
