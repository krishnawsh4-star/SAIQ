const express = require('express');
const router = express.Router();
const {
  getLinkedChildren,
  getParentNotifications,
  acknowledgeAlert,
  contactCollege,
} = require('../controllers/parentController');
const { protect, authorize } = require('../middleware/auth');

router.get('/children', protect, authorize('parent'), getLinkedChildren);
router.get('/notifications', protect, authorize('parent'), getParentNotifications);
router.post('/notifications/:id/acknowledge', protect, authorize('parent'), acknowledgeAlert);
router.post('/contact-college', protect, authorize('parent'), contactCollege);

module.exports = router;
