import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { api } from '../../services/api';
import Modal from '../common/Modal';
import { Camera, KeyRound, CheckCircle2, AlertTriangle, ShieldCheck, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

export const QRScannerModal = ({ isOpen, onClose, onSuccess }) => {
  const [tab, setTab] = useState('camera'); // 'camera' or 'pin'
  const [sessionPin, setSessionPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successResult, setSuccessResult] = useState(null);
  const [cameraActive, setCameraActive] = useState(false);

  const qrReaderRef = useRef(null);
  const html5QrCodeRef = useRef(null);

  // Stop camera helper
  const stopCamera = async () => {
    if (html5QrCodeRef.current) {
      try {
        if (html5QrCodeRef.current.isScanning) {
          await html5QrCodeRef.current.stop();
        }
        await html5QrCodeRef.current.clear();
      } catch (err) {
        console.warn('Error stopping scanner:', err);
      }
      html5QrCodeRef.current = null;
    }
    setCameraActive(false);
  };

  // Start camera scanner
  const startCamera = async () => {
    setErrorMsg('');
    try {
      const qrCodeId = 'reader-viewport';
      if (!document.getElementById(qrCodeId)) return;

      if (!html5QrCodeRef.current) {
        html5QrCodeRef.current = new Html5Qrcode(qrCodeId);
      }

      const config = {
        fps: 10,
        qrbox: { width: 220, height: 220 },
        aspectRatio: 1.0,
      };

      await html5QrCodeRef.current.start(
        { facingMode: 'environment' },
        config,
        async (decodedText) => {
          // Handled scan result
          await handleScanSuccess(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      console.warn('Camera start error:', err);
      setErrorMsg('Camera access unavailable or blocked. You can use the 6-character session PIN fallback.');
      setCameraActive(false);
    }
  };

  useEffect(() => {
    if (isOpen && tab === 'camera') {
      const timer = setTimeout(() => {
        startCamera();
      }, 300);
      return () => {
        clearTimeout(timer);
        stopCamera();
      };
    } else {
      stopCamera();
    }
  }, [isOpen, tab]);

  // Handle scanned payload
  const handleScanSuccess = async (decodedText) => {
    try {
      let payload = null;
      try {
        payload = JSON.parse(decodedText);
      } catch (e) {
        throw new Error('Unrecognized QR format.');
      }

      if (!payload || !payload.sid || !payload.tok) {
        throw new Error('Invalid or non-SAIQ attendance QR code.');
      }

      await submitAttendanceRecord({
        sessionId: payload.sid,
        token: payload.tok,
      });
    } catch (err) {
      setErrorMsg(err.message || 'Verification failed. Please scan current code.');
    }
  };

  // Handle PIN submission
  const handlePinSubmit = async (e) => {
    e.preventDefault();
    if (!sessionPin || sessionPin.trim().length < 5) {
      setErrorMsg('Please enter a valid 6-character session code.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      // Find active session by PIN or directly submit PIN
      // We pass the pin to the submit endpoint
      const res = await api.post('/attendance/submit', {
        sessionId: 'search_by_pin', // or pass pin directly
        pin: sessionPin.trim(),
      });

      if (res.success) {
        triggerSuccess(res.record);
      }
    } catch (err) {
      // If student needed session ID, we fetch active sessions
      try {
        const classesData = await api.get('/attendance/my-records');
        setErrorMsg(err.message || 'Failed to submit attendance.');
      } catch (e2) {
        setErrorMsg(err.message || 'Attendance submission error.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitAttendanceRecord = async (submissionPayload) => {
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      const res = await api.post('/attendance/submit', submissionPayload);
      if (res.success) {
        triggerSuccess(res.record);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Attendance recording failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerSuccess = (record) => {
    setSuccessResult(record);
    stopCamera();
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.6 },
      colors: ['#496653', '#8B967A', '#252A26'],
    });
    if (onSuccess) onSuccess(record);
  };

  const resetState = () => {
    stopCamera();
    setErrorMsg('');
    setSuccessResult(null);
    setSessionPin('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetState}
      title="Check In to Attendance"
      kicker="Student Verification Portal"
      maxWidth="max-w-md"
    >
      {successResult ? (
        <div className="text-center py-4">
          <div className="w-14 h-14 bg-[#EEF3EE] text-[#496653] border border-[#C6D8C9] rounded-full mx-auto flex items-center justify-center mb-3">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h4 className="font-serif text-xl text-ink font-normal mb-1">
            Attendance Successfully Recorded!
          </h4>
          <p className="text-xs text-ink-muted mb-4">
            Subject: <strong className="text-ink">{successResult.subject}</strong> ({successResult.subjectCode})
          </p>

          <div className="bg-[#EEF0EA] border border-[#DDE1D8] rounded p-3 text-xs text-ink space-y-1 mb-5">
            <div className="flex justify-between">
              <span className="text-ink-muted">Timestamp:</span>
              <span className="font-mono tabular-nums">
                {new Date(successResult.markedAt).toLocaleTimeString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Verification Method:</span>
              <span className="font-medium uppercase">
                {successResult.method === 'dynamic_qr' ? 'Dynamic QR Code' : 'Session Code PIN'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">Session Status:</span>
              <span className="text-[#496653] font-semibold">CONFIRMED</span>
            </div>
          </div>

          <button
            onClick={resetState}
            className="w-full py-2.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 transition-colors"
          >
            Done
          </button>
        </div>
      ) : (
        <div>
          {/* Tab Selector */}
          <div className="flex border border-[#DDE1D8] rounded p-1 bg-[#EEF0EA] mb-4">
            <button
              onClick={() => {
                setTab('camera');
                setErrorMsg('');
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded flex items-center justify-center space-x-1.5 transition-colors ${
                tab === 'camera'
                  ? 'bg-[#FFFFFF] text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Camera Scan</span>
            </button>
            <button
              onClick={() => {
                setTab('pin');
                setErrorMsg('');
                stopCamera();
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded flex items-center justify-center space-x-1.5 transition-colors ${
                tab === 'pin'
                  ? 'bg-[#FFFFFF] text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Enter Session PIN</span>
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 bg-[#F8ECEB] border border-[#E8C5C1] rounded text-xs text-[#A43E32] flex items-start space-x-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>{errorMsg}</div>
            </div>
          )}

          {tab === 'camera' ? (
            <div className="flex flex-col items-center">
              <div className="relative w-full aspect-square max-w-[260px] bg-ink/5 border-2 border-dashed border-[#DDE1D8] rounded overflow-hidden flex items-center justify-center mb-3">
                <div id="reader-viewport" className="w-full h-full" />
                {!cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-ink-muted bg-[#FFFFFF]">
                    <Camera className="w-8 h-8 mb-2 opacity-50" />
                    <p className="text-xs">Initializing device camera...</p>
                  </div>
                )}
              </div>
              <p className="text-[11px] text-ink-muted text-center max-w-xs mb-2">
                Point your camera at the rotating QR code projected in class. Codes refresh every 20 seconds.
              </p>
            </div>
          ) : (
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div>
                <label className="editorial-kicker block mb-1">6-Digit Session Code</label>
                <input
                  type="text"
                  maxLength={6}
                  value={sessionPin}
                  onChange={(e) => setSessionPin(e.target.value.toUpperCase())}
                  placeholder="e.g. 7X9K2B"
                  className="w-full text-center tracking-widest font-mono text-2xl font-bold py-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink transition-colors uppercase placeholder:text-ink-faint/50"
                  autoFocus
                />
                <p className="text-[11px] text-ink-muted mt-1 text-center">
                  Ask your course faculty for the active 6-character classroom PIN.
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || sessionPin.length < 5}
                className="w-full py-2.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50 transition-colors flex items-center justify-center space-x-2"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying Session...</span>
                  </>
                ) : (
                  <span>Submit Attendance</span>
                )}
              </button>
            </form>
          )}

          {/* Security & Presence Limitations Notice (Correction #4) */}
          <div className="mt-4 pt-3 border-t border-[#DDE1D8] flex items-start space-x-2 text-[10px] text-ink-muted leading-tight">
            <ShieldCheck className="w-4 h-4 text-[#747B73] flex-shrink-0 mt-0.5" />
            <p>
              <strong>Policy Disclaimer:</strong> Attendance verification uses single-use time-bound tokens and class roster validation. Physical attendance audits may be verified against institutional WiFi logs.
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default QRScannerModal;
