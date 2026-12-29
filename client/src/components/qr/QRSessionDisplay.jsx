import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { Clock, RefreshCw, Users, ShieldAlert, CheckCircle2, XSquare } from 'lucide-react';
import Badge from '../common/Badge';

export const QRSessionDisplay = ({
  session,
  onCloseSession,
  onSwitchToRoster,
}) => {
  const socket = useSocket();
  const [currentQR, setCurrentQR] = useState(session.qrDataUrl);
  const [sessionCode, setSessionCode] = useState(session.sessionCode);
  const [expiresAt, setExpiresAt] = useState(new Date(session.expiresAt));
  const [secondsRemaining, setSecondsRemaining] = useState(20);
  const [attendees, setAttendees] = useState([]);
  const [isRotating, setIsRotating] = useState(false);

  // Rotate QR code from backend
  const fetchRotatedQR = async () => {
    try {
      setIsRotating(true);
      const res = await api.get(`/attendance/session/${session._id}/qr`);
      if (res.success) {
        setCurrentQR(res.qrDataUrl);
        setSessionCode(res.sessionCode);
        setExpiresAt(new Date(res.expiresAt));
        setSecondsRemaining(res.rotationInterval || 20);
      }
    } catch (err) {
      console.error('Failed to rotate QR code:', err);
    } finally {
      setIsRotating(false);
    }
  };

  // Join WebSocket session room
  useEffect(() => {
    if (!socket || !session._id) return;
    socket.emit('join_session', session._id);

    // Initial fetch of attendees
    api.get(`/attendance/session/${session._id}/attendees`).then((res) => {
      if (res.success && res.roster) {
        setAttendees(res.roster.filter((r) => r.status === 'present' || r.status === 'late'));
      }
    });

    // Listen for real-time student check-ins
    const handleStudentAttended = (data) => {
      setAttendees((prev) => {
        // Prevent duplicate in UI list
        if (prev.some((a) => a.studentId === data.studentId)) return prev;
        return [
          {
            studentId: data.studentId,
            name: data.studentName,
            rollNumber: data.rollNumber,
            markedAt: data.markedAt,
            status: 'present',
            method: data.method,
          },
          ...prev,
        ];
      });
    };

    socket.on('student_attended', handleStudentAttended);

    return () => {
      socket.off('student_attended', handleStudentAttended);
      socket.emit('leave_session', session._id);
    };
  }, [socket, session._id]);

  // Rotation timer countdown
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const diff = Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
      setSecondsRemaining(diff);

      if (diff <= 0 && !isRotating) {
        fetchRotatedQR();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, isRotating]);

  return (
    <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-6 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Dynamic QR Code Box */}
        <div className="lg:col-span-6 flex flex-col items-center text-center border-b lg:border-b-0 lg:border-r border-[#DDE1D8] pb-6 lg:pb-0 lg:pr-8">
          <div className="flex items-center space-x-2 mb-2">
            <span className="editorial-kicker">Live Dynamic Attendance</span>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#EEF3EE] text-[#496653] border border-[#C6D8C9]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#496653] animate-pulse mr-1.5" />
              SESSION ACTIVE
            </span>
          </div>

          <h3 className="font-serif text-2xl text-ink font-normal mb-1">
            {session.subject}
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            Topic: {session.lectureTopic} &bull; Room: {session.room}
          </p>

          {/* QR Image Box */}
          <div className="relative p-3 bg-[#F7F8F5] border-2 border-[#DDE1D8] rounded-md shadow-inner">
            {currentQR ? (
              <img
                src={currentQR}
                alt="Dynamic Attendance QR"
                className="w-56 h-56 sm:w-64 sm:h-64 object-contain rounded"
              />
            ) : (
              <div className="w-64 h-64 flex items-center justify-center">
                <RefreshCw className="w-8 h-8 text-ink-muted animate-spin" />
              </div>
            )}

            {/* Token rotation countdown badge */}
            <div className="mt-2 flex items-center justify-center space-x-2 text-xs text-ink-muted">
              <Clock className="w-3.5 h-3.5" />
              <span>Token rotates in:</span>
              <span className="font-mono font-semibold text-ink tabular-nums">
                {secondsRemaining}s
              </span>
            </div>
          </div>

          {/* Session PIN Fallback */}
          <div className="mt-4 p-3 w-full max-w-xs bg-[#EEF0EA] border border-[#DDE1D8] rounded flex items-center justify-between">
            <div className="text-left">
              <p className="editorial-kicker text-[10px]">Session Fallback PIN</p>
              <p className="font-mono text-xl font-bold tracking-widest text-ink tabular-nums">
                {sessionCode}
              </p>
            </div>
            <button
              onClick={fetchRotatedQR}
              disabled={isRotating}
              className="text-xs font-medium text-ink-muted hover:text-ink flex items-center space-x-1 p-1 rounded hover:bg-[#FFFFFF] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRotating ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Notice & Limitations (Correction #4) */}
          <div className="mt-4 p-3 bg-[#F9F5EC] border border-[#EBDCB9] rounded text-left flex items-start space-x-2">
            <ShieldAlert className="w-4 h-4 text-[#B87B28] flex-shrink-0 mt-0.5" />
            <p className="text-[11px] text-[#9E6E2E] leading-tight">
              <strong>Institutional Notice:</strong> Dynamic QR codes validate active session participation and temporal freshness. QR scanning alone does not substitute for faculty physical verification.
            </p>
          </div>
        </div>

        {/* Right: Real-time Attendees Feed */}
        <div className="lg:col-span-6 flex flex-col h-full">
          <div className="flex items-center justify-between border-b border-[#DDE1D8] pb-3 mb-4">
            <div>
              <p className="editorial-kicker">Live Submissions Stream</p>
              <h4 className="font-serif text-lg text-ink font-normal flex items-center space-x-2">
                <span>Checked-In Students</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#EEF3EE] text-[#496653] font-sans font-medium">
                  {attendees.length} Present
                </span>
              </h4>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={onSwitchToRoster}
                className="text-xs font-medium px-3 py-1.5 bg-[#EEF0EA] hover:bg-[#E4E8DF] text-ink border border-[#DDE1D8] rounded transition-colors"
              >
                Manual Roster
              </button>
              <button
                onClick={onCloseSession}
                className="text-xs font-medium px-3 py-1.5 bg-[#A43E32] hover:bg-[#8E3328] text-white rounded transition-colors"
              >
                Finalize & Close
              </button>
            </div>
          </div>

          {/* Attendees List */}
          <div className="flex-1 overflow-y-auto max-h-[380px] divide-y divide-[#EEF0EA] pr-2">
            {attendees.length === 0 ? (
              <div className="py-12 text-center text-ink-muted">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs font-medium">Waiting for student check-ins...</p>
                <p className="text-[11px] mt-1 opacity-70">
                  Submissions via camera scan or session PIN will appear here in real-time.
                </p>
              </div>
            ) : (
              attendees.map((att, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between animate-fadeIn">
                  <div className="flex items-center space-x-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#496653]" />
                    <div>
                      <p className="text-xs font-semibold text-ink">{att.name}</p>
                      <p className="text-[11px] text-ink-muted font-mono">{att.rollNumber}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant="safe" size="sm">
                      {att.method === 'dynamic_qr' ? 'QR Scanned' : 'PIN Verified'}
                    </Badge>
                    <p className="text-[10px] text-ink-muted mt-0.5 font-mono">
                      {new Date(att.markedAt || Date.now()).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRSessionDisplay;
