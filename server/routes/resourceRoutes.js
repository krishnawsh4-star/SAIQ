const express = require('express');
const router = express.Router();
const { uploadResource, getResources, downloadResource } = require('../controllers/resourceController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/', protect, getResources);
router.post('/', protect, authorize('teacher', 'admin'), upload.single('file'), uploadResource);
router.post('/:id/download', protect, downloadResource);

module.exports = router;
