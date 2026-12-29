import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { Send, CheckCircle2, MessageSquare, Phone, Mail, Clock, HelpCircle } from 'lucide-react';

export const ContactCollegePage = () => {
  const { user } = useAuth();
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [urgency, setUrgency] = useState('Normal');
  const [isSending, setIsSending] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    api.get('/parent/children').then((res) => {
      if (res.success && res.children.length > 0) {
        setChildren(res.children);
        setSelectedChildId(res.children[0].studentId);
      }
    });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedChildId || !subject || !message) return;

    try {
      setIsSending(true);
      const res = await api.post('/parent/contact-college', {
        studentId: selectedChildId,
        subject,
        message,
        urgency,
      });

      if (res.success) {
        setSubmittedSuccess(true);
        setSubject('');
        setMessage('');
      }
    } catch (err) {
      alert(err.message || 'Error sending inquiry');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5">
        <p className="editorial-kicker">Direct Guardian Communication Channel</p>
        <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
          Contact College & Academic Mentors
        </h2>
        <p className="text-xs text-ink-muted mt-1 max-w-3xl">
          Transmit inquiries regarding your ward's attendance shortages, medical exemptions, or academic welfare directly to the Deanery and Class Incharge.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Form */}
        <div className="lg:col-span-7">
          <EditorialCard
            kicker="Official Inquiry Form"
            title="Transmit Message to College Faculty"
            subtitle="Communications are logged in the student's institutional record"
          >
            {submittedSuccess ? (
              <div className="py-8 text-center text-ink-muted">
                <div className="w-12 h-12 bg-[#EEF3EE] text-[#496653] border border-[#C6D8C9] rounded-full mx-auto flex items-center justify-center mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-xl text-ink font-normal mb-1">
                  Inquiry Dispatched Successfully
                </h3>
                <p className="text-xs max-w-md mx-auto leading-relaxed mb-4">
                  Your message has been delivered to the Academic Coordinator and Class Incharge. An in-app receipt confirmation has been logged.
                </p>
                <button
                  onClick={() => setSubmittedSuccess(false)}
                  className="px-4 py-2 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 transition-colors"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="editorial-kicker block mb-1">Select Ward</label>
                  <select
                    value={selectedChildId}
                    onChange={(e) => setSelectedChildId(e.target.value)}
                    className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink font-semibold focus:outline-none focus:border-ink"
                    required
                  >
                    {children.map((c) => (
                      <option key={c.studentId} value={c.studentId}>
                        {c.name} &bull; Roll: {c.rollNumber} ({c.className})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="editorial-kicker block mb-1">Inquiry Subject</label>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Clarification on Medical Absence & Exemption"
                      className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink font-medium focus:outline-none focus:border-ink"
                      required
                    />
                  </div>

                  <div>
                    <label className="editorial-kicker block mb-1">Urgency Priority</label>
                    <select
                      value={urgency}
                      onChange={(e) => setUrgency(e.target.value)}
                      className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink font-medium focus:outline-none focus:border-ink"
                    >
                      <option value="Normal">Normal Review (Within 2 business days)</option>
                      <option value="Urgent">Urgent (Attendance Shortage Warning)</option>
                      <option value="Critical">Critical / Examination Eligibility Inquiry</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="editorial-kicker block mb-1">Message Text</label>
                  <textarea
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Provide details regarding your inquiry, dates affected, or physician notes..."
                    className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
                    required
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSending}
                    className="px-5 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5 text-[#8B967A]" />
                    <span>{isSending ? 'Transmitting...' : 'Dispatch Message'}</span>
                  </button>
                </div>
              </form>
            )}
          </EditorialCard>
        </div>

        {/* Sidebar Info */}
        <div className="lg:col-span-5 space-y-5">
          <EditorialCard kicker="Institutional Directory" title="Deanery & Mentorship Desk">
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-[#EEF0EA] rounded border border-[#DDE1D8] space-y-1">
                <p className="font-semibold text-ink">Class Incharge: Prof. Elena Vance</p>
                <p className="text-ink-muted">Department of Computer Science</p>
                <p className="text-[11px] text-ink-muted">Office Hours: Mon, Wed, Fri 14:00 - 16:00</p>
                <p className="text-[11px] font-mono text-ink pt-1">elena@saiq.edu &bull; Ext 208</p>
              </div>

              <div className="p-3 bg-[#EEF0EA] rounded border border-[#DDE1D8] space-y-1">
                <p className="font-semibold text-ink">Academic Coordinator: Dr. Marcus Reed</p>
                <p className="text-ink-muted">Office of Academic Operations</p>
                <p className="text-[11px] text-ink-muted">Consultation Hours: Tue, Thu 10:00 - 12:00</p>
                <p className="text-[11px] font-mono text-ink pt-1">coordinator@saiq.edu &bull; Ext 104</p>
              </div>

              <div className="p-3 bg-[#F9F5EC] border border-[#EBDCB9] rounded text-[11px] text-[#9E6E2E] leading-relaxed">
                <strong>Emergency Notice:</strong> For immediate medical leaves exceeding 3 days, official physician documentation must also be submitted to the Student Affairs Desk within 5 days of resumption.
              </div>
            </div>
          </EditorialCard>
        </div>
      </div>
    </div>
  );
};

export default ContactCollegePage;
