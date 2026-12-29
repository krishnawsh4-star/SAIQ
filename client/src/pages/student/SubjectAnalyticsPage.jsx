import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { BarChart3, TrendingUp, TrendingDown, BookOpen, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const SubjectAnalyticsPage = () => {
  const [intel, setIntel] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/analytics/student');
      if (res.success) setIntel(res.intelligence);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Compiling Subject Intelligence Metrics...
        </p>
      </div>
    );
  }

  const subjects = intel?.subjectBreakdown || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Course Intelligence Portfolio</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Subject-Wise Attendance Analytics
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            In-depth performance, recovery metrics, and temporal trend history for each enrolled subject.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs">
          <span className="editorial-kicker">Policy Threshold:</span>
          <Badge variant="neutral" size="sm">
            {intel?.minimumRequiredThreshold || 75}% Minimum
          </Badge>
        </div>
      </div>

      {/* Grid of Subject Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {subjects.map((sub) => {
          const isShort = sub.percentage < sub.minThreshold;
          return (
            <div
              key={sub.subjectId}
              className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-6 shadow-sm flex flex-col justify-between space-y-4 hover:border-[#8B967A] transition-all"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="editorial-kicker">{sub.subjectCode}</span>
                    <h3 className="font-serif text-xl text-ink font-normal mt-0.5">
                      {sub.subjectName}
                    </h3>
                  </div>
                  <Badge
                    variant={
                      sub.riskStatus === 'critical'
                        ? 'critical'
                        : sub.riskStatus === 'at_risk'
                        ? 'warning'
                        : sub.riskStatus === 'exemplary'
                        ? 'exemplary'
                        : 'safe'
                    }
                    size="sm"
                    dot
                  >
                    {sub.riskLabel}
                  </Badge>
                </div>

                {/* Big Percentage & Metric Grid */}
                <div className="mt-4 pt-4 border-t border-[#DDE1D8] grid grid-cols-3 gap-3">
                  <div className="p-3 bg-[#EEF0EA] rounded text-center">
                    <p className="editorial-kicker text-[10px]">Attendance %</p>
                    <p
                      className={`font-serif text-2xl font-bold mt-1 tabular-nums ${
                        isShort ? 'text-[#A43E32]' : 'text-[#496653]'
                      }`}
                    >
                      {sub.percentage}%
                    </p>
                  </div>

                  <div className="p-3 bg-[#EEF0EA] rounded text-center">
                    <p className="editorial-kicker text-[10px]">Attended</p>
                    <p className="font-serif text-2xl text-ink font-bold mt-1 tabular-nums">
                      {sub.presentCount}
                      <span className="text-xs font-normal text-ink-muted">/{sub.totalConducted}</span>
                    </p>
                  </div>

                  <div className="p-3 bg-[#EEF0EA] rounded text-center">
                    <p className="editorial-kicker text-[10px]">Absences</p>
                    <p className="font-serif text-2xl text-ink font-bold mt-1 tabular-nums">
                      {sub.absentCount}
                    </p>
                  </div>
                </div>

                {/* Recovery or Buffer Note */}
                <div className="mt-3 p-3 bg-[#EEF0EA]/60 border border-[#DDE1D8] rounded text-xs flex items-center justify-between">
                  {sub.classesNeededToRecover > 0 ? (
                    <span className="text-[#A43E32] font-semibold flex items-center space-x-1">
                      <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                      <span>Must attend next {sub.classesNeededToRecover} consecutive classes</span>
                    </span>
                  ) : (
                    <span className="text-[#496653] font-semibold flex items-center space-x-1">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      <span>{sub.safeSkipsRemaining} safe lecture skips remaining</span>
                    </span>
                  )}
                  <span className="text-ink-muted text-[11px] font-mono">{sub.credits} Credits</span>
                </div>
              </div>

              {/* Recent 5-session mini indicators */}
              <div className="pt-3 border-t border-[#DDE1D8] flex items-center justify-between text-[11px] text-ink-muted">
                <span>Recent 5 Sessions:</span>
                <div className="flex items-center space-x-1.5">
                  {sub.recentHistory.map((h, idx) => (
                    <span
                      key={idx}
                      title={`${new Date(h.date).toLocaleDateString()}: ${h.status}`}
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold text-white ${
                        h.status === 'present'
                          ? 'bg-[#496653]'
                          : h.status === 'excused_leave'
                          ? 'bg-[#3B596A]'
                          : 'bg-[#A43E32]'
                      }`}
                    >
                      {h.status === 'present' ? 'P' : h.status === 'excused_leave' ? 'L' : 'A'}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SubjectAnalyticsPage;
