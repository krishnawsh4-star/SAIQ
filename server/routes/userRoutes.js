const express = require('express');
const router = express.Router();
const { getUsers, linkParentStudent, getAcademicStructure } = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, authorize('admin'), getUsers);
router.post('/link-parent', protect, authorize('admin'), linkParentStudent);
router.get('/academic-structure', protect, getAcademicStructure);

module.exports = router;
