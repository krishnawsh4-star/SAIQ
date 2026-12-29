const express = require('express');
const router = express.Router();
const {
  getFacultyAvailability,
  updateMyAvailability,
  getTimetable,
  assignSubstitute,
  publishAnnouncement,
} = require('../controllers/coordinatorController');
const { protect, authorize } = require('../middleware/auth');

router.get('/faculty-availability', protect, getFacultyAvailability);
router.put('/my-availability', protect, authorize('teacher'), updateMyAvailability);
router.get('/timetable', protect, getTimetable);
router.post('/assign-substitute', protect, authorize('coordinator', 'admin'), assignSubstitute);
router.post('/announcement', protect, authorize('coordinator', 'admin'), publishAnnouncement);

module.exports = router;
