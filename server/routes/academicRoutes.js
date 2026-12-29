const express = require('express');
const router = express.Router();
const { getStudentScores, saveStudentScore } = require('../controllers/academicController');
const { protect, authorize } = require('../middleware/auth');

router.get('/scores/:studentId?', protect, getStudentScores);
router.post('/score', protect, authorize('teacher', 'admin'), saveStudentScore);

module.exports = router;
