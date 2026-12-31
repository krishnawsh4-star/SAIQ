const { query } = require('../config/pg');
const {
  mapResource,
  fetchSubjectsMap,
  fetchUsersMap,
} = require('../services/pgHelpers');

// @desc    Upload new resource / note
// @route   POST /api/resources
// @access  Teacher, Admin
const uploadResource = async (req, res) => {
  try {
    const { title, description, subjectId, classId, lectureTopic, tags, classSessionDate } = req.body;

    if (!title || !subjectId) {
      return res.status(400).json({ success: false, message: 'Title and Subject are required.' });
    }

    const fileUrl = req.file
      ? `/uploads/${req.file.filename}`
      : req.body.fileUrl || '/uploads/sample_lecture_notes.pdf';
    const fileName = req.file ? req.file.originalname : req.body.fileName || 'Lecture_Notes.pdf';
    const fileSize = req.file ? `${(req.file.size / (1024 * 1024)).toFixed(1)} MB` : '1.8 MB';

    let fileType = 'pdf';
    if (fileName.endsWith('.docx') || fileName.endsWith('.doc')) fileType = 'doc';
    else if (fileName.endsWith('.pptx') || fileName.endsWith('.ppt')) fileType = 'slides';

    let resolvedClassId = classId;
    if (!resolvedClassId) {
      const { rows: subRows } = await query('SELECT class_id FROM subjects WHERE id = $1 LIMIT 1', [
        subjectId,
      ]);
      resolvedClassId = subRows[0]?.class_id;
    }

    const parsedTags = tags
      ? Array.isArray(tags)
        ? tags
        : tags.split(',').map((t) => t.trim())
      : ['Notes', 'Unit Lecture'];

    const { rows } = await query(
      `INSERT INTO resources (
        title, description, subject_id, class_id, uploaded_by_id,
        file_url, file_name, file_type, file_size, class_session_date,
        lecture_topic, tags
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12::text[])
      RETURNING *`,
      [
        title,
        description || '',
        subjectId,
        resolvedClassId,
        req.user._id,
        fileUrl,
        fileName,
        fileType,
        fileSize,
        classSessionDate ? new Date(classSessionDate) : new Date(),
        lectureTopic || 'Course Notes',
        parsedTags,
      ]
    );

    res.status(201).json({
      success: true,
      message: 'Resource uploaded successfully.',
      resource: mapResource(rows[0]),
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
    const conditions = [];
    const params = [];

    if (subjectId) {
      params.push(subjectId);
      conditions.push(`subject_id = $${params.length}`);
    }
    if (classId) {
      params.push(classId);
      conditions.push(`class_id = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(title ILIKE $${idx} OR description ILIKE $${idx} OR lecture_topic ILIKE $${idx})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const { rows } = await query(
      `SELECT * FROM resources ${where} ORDER BY class_session_date DESC, created_at DESC`,
      params
    );

    const [subjectMap, userMap] = await Promise.all([
      fetchSubjectsMap(rows.map((r) => r.subject_id)),
      fetchUsersMap(rows.map((r) => r.uploaded_by_id)),
    ]);

    const resources = rows.map((r) => mapResource(r, { subjectMap, userMap }));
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
    const { rows } = await query(
      `UPDATE resources
       SET download_count = download_count + 1, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    const resource = mapResource(rows[0]);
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
