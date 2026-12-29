const Resource = require('../models/Resource');
const Subject = require('../models/Subject');
const Class = require('../models/Class');
const { createNotification } = require('../services/notificationService');

// @desc    Upload new resource / note
// @route   POST /api/resources
// @access  Teacher, Admin
const uploadResource = async (req, res) => {
  try {
    const { title, description, subjectId, classId, lectureTopic, tags, classSessionDate } = req.body;

    if (!title || !subjectId) {
      return res.status(400).json({ success: false, message: 'Title and Subject are required.' });
    }

    const fileUrl = req.file ? `/uploads/${req.file.filename}` : req.body.fileUrl || '/uploads/sample_lecture_notes.pdf';
    const fileName = req.file ? req.file.originalname : req.body.fileName || 'Lecture_Notes.pdf';
    const fileSize = req.file ? `${(req.file.size / (1024 * 1024)).toFixed(1)} MB` : '1.8 MB';

    let fileType = 'pdf';
    if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) fileType = 'doc';
    else if (fileName.endsWith('.pptx') || fileName.endsWith('.ppt')) fileType = 'slides';

    const resource = await Resource.create({
      title,
      description: description || '',
      subject: subjectId,
      classId: classId || (await Subject.findById(subjectId))?.classId,
      uploadedBy: req.user._id,
      fileUrl,
      fileName,
      fileType,
      fileSize,
      classSessionDate: classSessionDate ? new Date(classSessionDate) : new Date(),
      lectureTopic: lectureTopic || 'Course Notes',
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map((t) => t.trim())) : ['Notes', 'Unit Lecture'],
    });

    res.status(201).json({
      success: true,
      message: 'Resource uploaded successfully.',
      resource,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get resources with optional filters
// @route   GET /api/resources
// @access  Authenticated
const getResources = async (req, res) => {
  try {
    const { subjectId, classId, search } = req.query;
    const query = {};

    if (subjectId) query.subject = subjectId;
    if (classId) query.classId = classId;
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { lectureTopic: { $regex: search, $options: 'i' } },
      ];
    }

    const resources = await Resource.find(query)
      .populate('subject', 'name code')
      .populate('uploadedBy', 'name role')
      .sort({ classSessionDate: -1, createdAt: -1 });

    res.json({ success: true, count: resources.length, resources });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Download / increment download counter
// @route   POST /api/resources/:id/download
// @access  Authenticated
const downloadResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    resource.downloadCount += 1;
    await resource.save();

    res.json({
      success: true,
      fileUrl: resource.fileUrl,
      fileName: resource.fileName,
      downloadCount: resource.downloadCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  uploadResource,
  getResources,
  downloadResource,
};
