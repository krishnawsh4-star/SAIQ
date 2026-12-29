const express = require('express');
const router = express.Router();
const {
  createSession,
  getSessionQR,
  closeSession,
  submitAttendance,
  markRosterAttendance,
  correctAttendanceRecord,
  getSessionAttendees,
  getAuditLogs,
  getMyAttendanceRecords,
} = require('../controllers/attendanceController');
const { protect, authorize } = require('../middleware/auth');

router.post('/session/start', protect, authorize('teacher', 'admin'), createSession);
router.get('/session/:id/qr', protect, authorize('teacher', 'admin'), getSessionQR);
router.put('/session/:id/close', protect, authorize('teacher', 'admin'), closeSession);
router.get('/session/:id/attendees', protect, authorize('teacher', 'admin'), getSessionAttendees);
router.post('/roster/mark', protect, authorize('teacher', 'admin'), markRosterAttendance);

// Student attendance submission
router.post('/submit', protect, authorize('student'), submitAttendance);
router.get('/my-records', protect, authorize('student'), getMyAttendanceRecords);

// Corrections and Audit Log (Correction #6)
router.put('/record/:id/correct', protect, authorize('admin', 'teacher'), correctAttendanceRecord);
router.get('/audit-logs', protect, authorize('admin'), getAuditLogs);

module.exports = router;
