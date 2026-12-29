const express = require('express');
const router = express.Router();
const {
  submitFeedback,
  getMyFeedback,
  getAllFeedback,
  respondFeedback,
} = require('../controllers/feedbackController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, authorize('student'), submitFeedback);
router.get('/my', protect, authorize('student'), getMyFeedback);
router.get('/', protect, authorize('admin', 'teacher', 'coordinator'), getAllFeedback);
router.put('/:id/respond', protect, authorize('admin', 'coordinator', 'teacher'), respondFeedback);

module.exports = router;
