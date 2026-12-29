const express = require('express');
const router = express.Router();
const {
  applyLeave,
  getMyLeaves,
  getAllLeaves,
  reviewLeave,
} = require('../controllers/leaveController');
const { protect, authorize } = require('../middleware/auth');

router.post('/apply', protect, authorize('student'), applyLeave);
router.get('/my', protect, authorize('student'), getMyLeaves);
router.get('/', protect, authorize('teacher', 'admin'), getAllLeaves);
router.put('/:id/review', protect, authorize('teacher', 'admin'), reviewLeave);

module.exports = router;
