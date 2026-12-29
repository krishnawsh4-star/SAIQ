import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { MessageSquare, Plus, CheckCircle2, Clock, AlertCircle, Send } from 'lucide-react';

export const FeedbackComplaintsPage = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [respondModalOpen, setRespondModalOpen] = useState(false);
  const [targetTicket, setTargetTicket] = useState(null);
  const [officialResponse, setOfficialResponse] = useState('');
  const [responseStatus, setResponseStatus] = useState('resolved');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    category: 'attendance_discrepancy',
    subject: '',
    description: '',
  });

  const isStudent = user?.role === 'student';

  const loadTickets = async () => {
    try {
      setLoading(true);
      const endpoint = isStudent ? '/feedback/my' : '/feedback';
      const res = await api.get(endpoint);
      if (res.success) {
        setTickets(res.tickets || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, [user]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    try {
      setIsSubmitting(true);
      const res = await api.post('/feedback', form);
      if (res.success) {
        alert(`Grievance submitted. Reference Ticket ID: ${res.feedback.ticketId}`);
        setCreateModalOpen(false);
        setForm({
          category: 'attendance_discrepancy',
          subject: '',
          description: '',
        });
        loadTickets();
      }
    } catch (err) {
      alert(err.message || 'Error submitting grievance');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRespondTicket = async (e) => {
    e.preventDefault();
    if (!targetTicket) return;

    try {
      setIsSubmitting(true);
      const res = await api.put(`/feedback/${targetTicket._id}/respond`, {
        status: responseStatus,
        officialResponse,
      });

      if (res.success) {
        alert('Official response recorded and resolution state updated.');
        setRespondModalOpen(false);
        loadTickets();
      }
    } catch (err) {
      alert(err.message || 'Error resolving ticket');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Grievance Bureau & Institutional Accountability</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Feedback & Complaint Redressal
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Submit attendance discrepancies, teaching evaluation feedback, and campus grievances with transparent multi-stage status resolution.
          </p>
        </div>

        {isStudent && (
          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-4 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors"
          >
            <Plus className="w-4 h-4 text-[#8B967A]" />
            <span>Submit Grievance / Feedback</span>
          </button>
        )}
      </div>

      {/* Tickets List */}
      <EditorialCard
        kicker="Docket Overview"
        title={isStudent ? 'My Grievance Submissions' : 'Campus Grievance Docket'}
        subtitle={`Tracking ${tickets.length} tickets`}
      >
        <div className="space-y-4 -mx-1">
          {tickets.length === 0 ? (
            <div className="py-12 text-center text-ink-muted">
              <MessageSquare className="w-8 h-8 text-ink-muted mx-auto mb-2 opacity-40" />
              <p className="text-xs font-semibold text-ink">No tickets on record</p>
              <p className="text-[11px] mt-0.5">All attendance audits and feedback dockets are cleared.</p>
            </div>
          ) : (
            tickets.map((t) => (
              <div
                key={t._id}
                className="bg-[#FFFFFF] border border-[#DDE1D8] rounded p-5 space-y-3 hover:border-[#8B967A] transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#EEF0EA] pb-3">
                  <div className="flex items-center space-x-2.5">
                    <span className="font-mono text-xs font-bold text-[#252A26] bg-[#EEF0EA] px-2 py-0.5 rounded border border-[#DDE1D8]">
                      {t.ticketId}
                    </span>
                    <span className="font-semibold text-xs text-ink">{t.subject}</span>
                    <Badge variant="neutral" size="sm">
                      {t.category.replace('_', ' ')}
                    </Badge>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Badge
                      variant={
                        t.status === 'resolved'
                          ? 'safe'
                          : t.status === 'under_review'
                          ? 'warning'
                          : 'neutral'
                      }
                      size="sm"
                      dot
                    >
                      {t.status.replace('_', ' ')}
                    </Badge>
                    <span className="text-[10px] text-ink-muted font-mono">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-ink-muted leading-relaxed">{t.description}</p>

                {/* Official Response Box if any */}
                {t.officialResponse ? (
                  <div className="p-3 bg-[#EEF3EE] border border-[#C6D8C9] rounded text-xs space-y-1">
                    <p className="font-semibold text-[#496653] flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Official Institutional Resolution:</span>
                    </p>
                    <p className="text-ink leading-relaxed">{t.officialResponse}</p>
                    <p className="text-[10px] text-[#496653] opacity-80 pt-1">
                      Responded by {t.respondedBy?.name || 'Department Authority'} on{' '}
                      {new Date(t.respondedAt || Date.now()).toLocaleDateString()}
                    </p>
                  </div>
                ) : (
                  !isStudent && (
                    <div className="pt-2 flex justify-end">
                      <button
                        onClick={() => {
                          setTargetTicket(t);
                          setOfficialResponse('');
                          setResponseStatus('resolved');
                          setRespondModalOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 transition-colors"
                      >
                        Provide Official Response
                      </button>
                    </div>
                  )
                )}
              </div>
            ))
          )}
        </div>
      </EditorialCard>

      {/* Submit Ticket Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Submit Academic Feedback or Grievance"
        kicker="Formal Student Petition"
      >
        <form onSubmit={handleCreateTicket} className="space-y-4">
          <div>
            <label className="editorial-kicker block mb-1">Classification Category</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
            >
              <option value="attendance_discrepancy">Attendance Discrepancy / Scan Failure</option>
              <option value="academic_support">Course Curriculum & Academic Support</option>
              <option value="teaching_feedback">Faculty Evaluation & Teaching Pedagogy</option>
              <option value="facilities">Classroom Facilities & WiFi Connectivity</option>
              <option value="other">General Administrative Inquiry</option>
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Subject Headline</label>
            <input
              type="text"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              placeholder="e.g. Attendance Correction Requested for DSA Lecture on Nov 4"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              required
            />
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Detailed Statement</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="State the circumstances, class session date, and specific adjustment requested..."
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
              required
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              File Petition
            </button>
          </div>
        </form>
      </Modal>

      {/* Faculty Response Modal */}
      <Modal
        isOpen={respondModalOpen}
        onClose={() => setRespondModalOpen(false)}
        title="Resolve Grievance Docket"
        kicker="Official Administrative Determination"
      >
        <form onSubmit={handleRespondTicket} className="space-y-4">
          <div className="p-3 bg-[#EEF0EA] rounded text-xs space-y-1">
            <p>
              <strong>Ticket:</strong> {targetTicket?.ticketId} &bull; {targetTicket?.subject}
            </p>
            <p className="text-ink-muted">"{targetTicket?.description}"</p>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Docket State</label>
            <select
              value={responseStatus}
              onChange={(e) => setResponseStatus(e.target.value)}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-semibold"
            >
              <option value="resolved">Resolved & Closed</option>
              <option value="under_review">Mark Under Investigation</option>
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Official Resolution Explanation</label>
            <textarea
              rows={3}
              value={officialResponse}
              onChange={(e) => setOfficialResponse(e.target.value)}
              placeholder="State the institutional findings, corrections made, or guidance offered to student..."
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
              required
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setRespondModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              Publish Determination
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default FeedbackComplaintsPage;
