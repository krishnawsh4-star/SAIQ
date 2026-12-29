import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import { GraduationCap, Award, BookOpen, Layers, CheckCircle2 } from 'lucide-react';

export const ScoreTrackerPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadScores = async () => {
    try {
      setLoading(true);
      const res = await api.get('/academic/scores');
      if (res.success) {
        setData(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScores();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Calculating CGPA & Academic Standings...
        </p>
      </div>
    );
  }

  const scores = data?.scores || [];
  const cgpa = data?.cgpa || 0;
  const totalCredits = data?.totalCredits || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5">
        <p className="editorial-kicker">Academic Performance Intelligence</p>
        <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
          Score Tracker & CGPA Engine
        </h2>
        <p className="text-xs text-ink-muted mt-1 max-w-3xl">
          Granular breakdown of internal assessments, midterms, and semester examinations calculated dynamically against the institutional 10-point credit scale.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          kicker="Calculated CGPA"
          value={cgpa}
          unit="/ 10.0"
          label="Cumulative Grade Point Average"
          status={{
            variant: cgpa >= 8.5 ? 'exemplary' : cgpa >= 7.0 ? 'safe' : 'warning',
            text: cgpa >= 8.5 ? 'First Class with Distinction' : 'First Class Standing',
          }}
          icon={GraduationCap}
        />
        <StatsCard
          kicker="Credits Earned"
          value={totalCredits}
          label="Semester Credit Total"
          sublabel="All registered courses"
          icon={Layers}
        />
        <StatsCard
          kicker="Grading Standard"
          value="10-Point"
          label="UGC / AICTE Scale"
          sublabel="Configured in Institution Policies"
          icon={Award}
        />
      </div>

      {/* Scores Table */}
      <EditorialCard
        kicker="Course-by-Course Evaluation"
        title="Semester Academic Score Ledger"
        subtitle="Individual assessments contributing to cumulative grade"
      >
        <div className="overflow-x-auto -mx-5 -my-2">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#DDE1D8] bg-[#EEF0EA]/50 text-ink-muted">
                <th className="py-2.5 px-4 font-semibold">Course</th>
                <th className="py-2.5 px-3 font-semibold text-center">Int. 1 (20)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Int. 2 (20)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Assign. (10)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Midterm (25)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Total (100)</th>
                <th className="py-2.5 px-3 font-semibold text-center">Grade</th>
                <th className="py-2.5 px-4 font-semibold text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0EA]">
              {scores.map((sc) => (
                <tr key={sc.id} className="hover:bg-[#FFFFFF]">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink">{sc.subjectName}</div>
                    <div className="text-[11px] text-ink-muted font-mono">
                      {sc.subjectCode} &bull; {sc.credits} Credits
                    </div>
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums text-ink-muted">
                    {sc.internal1}
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums text-ink-muted">
                    {sc.internal2}
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums text-ink-muted">
                    {sc.assignmentScore}
                  </td>
                  <td className="py-3 px-3 text-center tabular-nums text-ink-muted">
                    {sc.midtermMarks}
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-ink tabular-nums">
                    {sc.totalMarks}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="font-mono font-bold text-xs px-2 py-0.5 rounded bg-[#EEF0EA] border border-[#DDE1D8]">
                      {sc.gradeLetter}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-serif font-bold text-sm text-[#496653] tabular-nums">
                    {sc.gradePoint}.0
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </EditorialCard>
    </div>
  );
};

export default ScoreTrackerPage;
