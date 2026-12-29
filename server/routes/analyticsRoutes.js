const express = require('express');
const router = express.Router();
const {
  getStudentAnalytics,
  simulateWhatIf,
  getAbsenceRecovery,
  getClassAnalytics,
  getInstitutionalAnalytics,
} = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/student/:studentId?', protect, getStudentAnalytics);
router.post('/what-if', protect, simulateWhatIf);
router.get('/absence-recovery', protect, authorize('student'), getAbsenceRecovery);
router.get('/class/:classId', protect, authorize('teacher', 'admin', 'coordinator'), getClassAnalytics);
router.get('/institution', protect, authorize('admin', 'coordinator'), getInstitutionalAnalytics);

module.exports = router;
