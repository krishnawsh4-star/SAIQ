import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { Compass, BookOpen, Download, Calendar, CheckCircle2, FileText, ArrowRight } from 'lucide-react';

export const AbsenceRecoveryPage = () => {
  const [recoveryItems, setRecoveryItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/analytics/absence-recovery');
      if (res.success) {
        setRecoveryItems(res.recoveryItems || []);
      }
    } catch (err) {
      console.error('Failed to load absence recovery kit:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDownload = async (resourceId, fileName) => {
    try {
      await api.post(`/resources/${resourceId}/download`);
      alert(`Downloading ${fileName}... Resource accessed.`);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Synchronizing Missed Lecture Modules & Study Kits...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5">
        <p className="editorial-kicker">Standout Academic Continuity Tool</p>
        <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
          Absence Recovery Assistant
        </h2>
        <p className="text-xs text-ink-muted mt-1 max-w-3xl">
          Don't let a missed lecture turn into an academic setback. Every lecture marked absent automatically aggregates the syllabus topic, teacher presentation slides, lecture guides, and peer study links.
        </p>
      </div>

      {recoveryItems.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-12 text-center text-ink-muted">
          <CheckCircle2 className="w-12 h-12 text-[#496653] mx-auto mb-3" />
          <h3 className="font-serif text-xl text-ink font-normal mb-1">
            Zero Unrecovered Absences!
          </h3>
          <p className="text-xs max-w-md mx-auto">
            You currently have no unrecovered lecture absences logged this semester. Keep up the consistent record!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>
              Showing <strong className="text-ink">{recoveryItems.length}</strong> missed sessions with matched study packages
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {recoveryItems.map((item) => (
              <div
                key={item.recordId}
                className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-6 shadow-sm hover:border-[#8B967A] transition-colors"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#DDE1D8] pb-4 mb-4">
                  <div>
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="editorial-kicker">{item.subjectCode}</span>
                      <Badge variant={item.status === 'excused_leave' ? 'info' : 'critical'} size="sm">
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <h3 className="font-serif text-xl text-ink font-normal">{item.subject}</h3>
                    <p className="text-xs text-ink-muted mt-0.5">
                      Lecture Topic: <span className="font-medium text-ink">{item.topic}</span>
                    </p>
                  </div>

                  <div className="flex items-center space-x-2 text-xs text-ink-muted">
                    <Calendar className="w-4 h-4 text-ink-faint" />
                    <span>
                      {new Date(item.date).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                {/* Associated Resources */}
                <div>
                  <p className="editorial-kicker text-[10px] mb-3">
                    Curated Materials for This Missed Class
                  </p>

                  {item.resources.length === 0 ? (
                    <p className="text-xs text-ink-muted italic py-2">
                      No lecture files uploaded yet by course faculty for this topic. Please consult your course instructor during office hours.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {item.resources.map((res) => (
                        <div
                          key={res.id}
                          className="p-3 bg-[#EEF0EA] border border-[#DDE1D8] rounded flex flex-col justify-between space-y-2 hover:bg-[#E2E7DE] transition-colors"
                        >
                          <div>
                            <div className="flex items-center space-x-2 text-xs font-semibold text-ink">
                              <FileText className="w-4 h-4 text-[#747B73] flex-shrink-0" />
                              <span className="truncate">{res.title}</span>
                            </div>
                            {res.description && (
                              <p className="text-[11px] text-ink-muted line-clamp-2 mt-1">
                                {res.description}
                              </p>
                            )}
                          </div>

                          <div className="pt-2 border-t border-[#DDE1D8] flex items-center justify-between text-[10px] text-ink-muted">
                            <span>
                              {res.fileType.toUpperCase()} &bull; {res.fileSize}
                            </span>
                            <button
                              onClick={() => handleDownload(res.id, res.title)}
                              className="font-semibold text-ink hover:text-[#496653] flex items-center space-x-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AbsenceRecoveryPage;
