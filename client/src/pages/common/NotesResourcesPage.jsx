import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import { FolderOpen, Upload, Download, Search, FileText, Calendar, Tag, CheckCircle2 } from 'lucide-react';

export const NotesResourcesPage = () => {
  const { user } = useAuth();
  const [resources, setResources] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    subjectId: '',
    lectureTopic: '',
    classSessionDate: new Date().toISOString().split('T')[0],
    tags: 'Notes, Unit Lecture',
  });
  const [isUploading, setIsUploading] = useState(false);

  const canUpload = user?.role === 'teacher' || user?.role === 'admin';

  const loadData = async () => {
    try {
      setLoading(true);
      const [resData, structData] = await Promise.all([
        api.get('/resources'),
        api.get('/users/academic-structure'),
      ]);

      if (resData.success) setResources(resData.resources || []);
      if (structData.success) {
        setSubjects(structData.subjects || []);
        if (structData.subjects.length > 0 && !uploadForm.subjectId) {
          setUploadForm((prev) => ({ ...prev, subjectId: structData.subjects[0]._id }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsUploading(true);
      const res = await api.post('/resources', uploadForm);
      if (res.success) {
        alert('Study material published successfully.');
        setUploadModalOpen(false);
        setUploadForm({
          title: '',
          description: '',
          subjectId: subjects[0]?._id || '',
          lectureTopic: '',
          classSessionDate: new Date().toISOString().split('T')[0],
          tags: 'Notes, Unit Lecture',
        });
        loadData();
      }
    } catch (err) {
      alert(err.message || 'Error uploading resource');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async (resourceId, title) => {
    try {
      await api.post(`/resources/${resourceId}/download`);
      alert(`Downloading ${title}... Resource counter incremented.`);
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const filtered = resources.filter((r) => {
    if (selectedSubject && r.subject?._id !== selectedSubject) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = r.title.toLowerCase().includes(q);
      const matchTopic = r.lectureTopic?.toLowerCase().includes(q);
      const matchDesc = r.description?.toLowerCase().includes(q);
      if (!matchTitle && !matchTopic && !matchDesc) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Curriculum Repository & Absence Catch-Up</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Notes & Academic Resources
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Official faculty presentation slide decks, comprehensive unit guides, and missed class catch-up packages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canUpload && (
            <button
              onClick={() => setUploadModalOpen(true)}
              className="px-4 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors"
            >
              <Upload className="w-4 h-4 text-[#8B967A]" />
              <span>Publish New Notes</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center space-x-2 flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resources by title, topic, or keyword..."
            className="w-full text-xs py-1.5 px-2 bg-transparent text-ink placeholder:text-ink-faint focus:outline-none font-medium"
          />
        </div>

        <div className="flex items-center space-x-2">
          <span className="editorial-kicker">Course:</span>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="text-xs py-1.5 px-3 bg-[#EEF0EA] border border-[#DDE1D8] rounded text-ink focus:outline-none font-medium"
          >
            <option value="">All Courses ({resources.length})</option>
            {subjects.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Resources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.length === 0 ? (
          <div className="col-span-full py-16 text-center text-ink-muted bg-[#FFFFFF] border border-[#DDE1D8] rounded-md">
            <FolderOpen className="w-10 h-10 text-ink-muted mx-auto mb-2 opacity-40" />
            <p className="text-xs font-semibold text-ink">No course materials match your criteria</p>
            <p className="text-[11px] mt-1">Try selecting a different course or clearing your search query.</p>
          </div>
        ) : (
          filtered.map((r) => (
            <div
              key={r._id}
              className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-5 flex flex-col justify-between shadow-sm hover:border-[#8B967A] transition-all space-y-4"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="editorial-kicker text-[10px]">
                    {r.subject?.code || 'Course Note'}
                  </span>
                  <Badge variant="neutral" size="sm">
                    {r.fileType} &bull; {r.fileSize}
                  </Badge>
                </div>

                <h3 className="font-serif text-lg text-ink font-normal leading-snug">{r.title}</h3>
                <p className="text-[11px] text-ink-muted mt-1 line-clamp-2 leading-relaxed">
                  {r.description || 'Instructional lecture guide and tutorial exercises.'}
                </p>

                <div className="mt-3 pt-3 border-t border-[#EEF0EA] space-y-1 text-[11px] text-ink-muted">
                  <p>
                    Topic: <strong className="text-ink">{r.lectureTopic}</strong>
                  </p>
                  <p className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-ink-faint" />
                    <span>
                      Lecture Date:{' '}
                      {new Date(r.classSessionDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </p>
                  <p>Faculty: {r.uploadedBy?.name || 'Department Staff'}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-[#DDE1D8] flex items-center justify-between">
                <span className="text-[10px] text-ink-faint font-mono">
                  {r.downloadCount} Downloads
                </span>

                <button
                  onClick={() => handleDownload(r._id, r.title)}
                  className="px-3 py-1.5 bg-[#252A26] hover:bg-ink/90 text-canvas rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-[#8B967A]" />
                  <span>Download Material</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Upload Resource Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Publish Lecture Study Material"
        kicker="Curriculum Repository"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className="editorial-kicker block mb-1">Select Course / Subject</label>
            <select
              value={uploadForm.subjectId}
              onChange={(e) => setUploadForm({ ...uploadForm, subjectId: e.target.value })}
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              required
            >
              {subjects.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Document Title</label>
            <input
              type="text"
              value={uploadForm.title}
              onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
              placeholder="e.g. Dynamic Programming & Knapsack Problem Guide"
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="editorial-kicker block mb-1">Lecture Topic</label>
              <input
                type="text"
                value={uploadForm.lectureTopic}
                onChange={(e) => setUploadForm({ ...uploadForm, lectureTopic: e.target.value })}
                placeholder="e.g. Unit 4: DP Algorithms"
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label className="editorial-kicker block mb-1">Associated Class Date</label>
              <input
                type="date"
                value={uploadForm.classSessionDate}
                onChange={(e) => setUploadForm({ ...uploadForm, classSessionDate: e.target.value })}
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink font-medium"
                required
              />
            </div>
          </div>

          <div>
            <label className="editorial-kicker block mb-1">Document Abstract / Description</label>
            <textarea
              rows={3}
              value={uploadForm.description}
              onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
              placeholder="Brief summary of syllabus coverage, tutorial exercises, and reading references..."
              className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setUploadModalOpen(false)}
              className="px-3 py-1.5 border border-[#DDE1D8] rounded text-xs text-ink-muted hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="px-4 py-1.5 bg-[#252A26] text-canvas rounded text-xs font-semibold hover:bg-ink/90 disabled:opacity-50"
            >
              Publish Resource
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default NotesResourcesPage;
