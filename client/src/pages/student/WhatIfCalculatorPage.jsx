import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import StatsCard from '../../components/common/StatsCard';
import Badge from '../../components/common/Badge';
import { Calculator, ArrowRight, TrendingUp, TrendingDown, HelpCircle, CheckCircle2 } from 'lucide-react';

export const WhatIfCalculatorPage = () => {
  const [intel, setIntel] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState('overall');
  const [attendNext, setAttendNext] = useState(5);
  const [missNext, setMissNext] = useState(0);
  const [simulation, setSimulation] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load student stats
  const loadIntelligence = async () => {
    try {
      setLoading(true);
      const res = await api.get('/analytics/student');
      if (res.success) {
        setIntel(res.intelligence);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntelligence();
  }, []);

  // Run dynamic simulation
  const runSimulation = async () => {
    try {
      const res = await api.post('/analytics/what-if', {
        subjectId: selectedSubjectId,
        attendNextN: attendNext,
        missNextM: missNext,
      });
      if (res.success) {
        setSimulation(res.result);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (intel) {
      runSimulation();
    }
  }, [intel, selectedSubjectId, attendNext, missNext]);

  const minThreshold = intel?.minimumRequiredThreshold || 75;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5">
        <p className="editorial-kicker">Predictive Academic Modeling</p>
        <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
          "What-If" Attendance Simulator
        </h2>
        <p className="text-xs text-ink-muted mt-1 max-w-3xl">
          Simulate future attendance trajectories based on your actual verified records. Understand how upcoming attendances or absences will quantitatively impact your term percentage.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Scenario Controls */}
        <div className="lg:col-span-5 space-y-6">
          <EditorialCard
            kicker="Simulation Parameters"
            title="Configure Future Scenarios"
            subtitle="Adjust projected lecture attendances and absences"
          >
            <div className="space-y-5">
              {/* Subject Selector */}
              <div>
                <label className="editorial-kicker block mb-1">Target Subject or Overall</label>
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="w-full text-xs py-2.5 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink font-medium focus:outline-none focus:border-ink"
                >
                  <option value="overall">All Courses Combined (Overall Aggregate)</option>
                  {(intel?.subjectBreakdown || []).map((s) => (
                    <option key={s.subjectId} value={s.subjectId}>
                      {s.subjectName} ({s.subjectCode}) &bull; Current: {s.percentage}%
                    </option>
                  ))}
                </select>
              </div>

              {/* Slider 1: Classes to Attend */}
              <div className="p-4 bg-[#FFFFFF] border border-[#DDE1D8] rounded space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-ink">Attend Next Lectures</span>
                  <span className="font-mono text-base font-bold text-[#496653] tabular-nums">
                    +{attendNext} Classes
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="25"
                  value={attendNext}
                  onChange={(e) => setAttendNext(Number(e.target.value))}
                  className="w-full accent-[#496653] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-ink-muted">
                  <span>0</span>
                  <span>10</span>
                  <span>20</span>
                  <span>25 Classes</span>
                </div>
              </div>

              {/* Slider 2: Classes to Miss */}
              <div className="p-4 bg-[#FFFFFF] border border-[#DDE1D8] rounded space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-ink">Miss / Skip Next Lectures</span>
                  <span className="font-mono text-base font-bold text-[#A43E32] tabular-nums">
                    -{missNext} Classes
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="15"
                  value={missNext}
                  onChange={(e) => setMissNext(Number(e.target.value))}
                  className="w-full accent-[#A43E32] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-ink-muted">
                  <span>0</span>
                  <span>5</span>
                  <span>10</span>
                  <span>15 Classes</span>
                </div>
              </div>

              {/* Mathematical Methodology Box */}
              <div className="p-3 bg-[#EEF0EA] border border-[#DDE1D8] rounded text-xs text-ink-muted space-y-1">
                <p className="font-semibold text-ink flex items-center space-x-1">
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Exact Mathematical Formulation</span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  Projected Percentage = <span className="font-mono text-ink font-medium">(P + X) / (T + X + Y) &times; 100</span>, where <em>P</em> = current attended, <em>T</em> = current total, <em>X</em> = future attended, and <em>Y</em> = future missed.
                </p>
              </div>
            </div>
          </EditorialCard>
        </div>

        {/* Projected Results */}
        <div className="lg:col-span-7 space-y-6">
          {simulation && (
            <>
              {/* Simulation Comparison Hero */}
              <div className="bg-[#FFFFFF] border border-[#DDE1D8] rounded-md p-6 shadow-sm">
                <p className="editorial-kicker mb-1">Projected Outcome</p>
                <h3 className="font-serif text-2xl text-ink font-normal mb-4">
                  Scenario Forecast Analysis
                </h3>

                <div className="grid grid-cols-2 gap-4 border-b border-[#DDE1D8] pb-6 mb-6">
                  {/* Current */}
                  <div className="p-4 bg-[#EEF0EA] rounded border border-[#DDE1D8]">
                    <p className="editorial-kicker text-[10px]">Current Baseline</p>
                    <div className="flex items-baseline space-x-1.5 mt-1">
                      <span className="font-serif text-3xl sm:text-4xl font-normal text-ink tabular-nums">
                        {simulation.current.percentage}
                      </span>
                      <span className="text-sm font-semibold text-ink-muted">%</span>
                    </div>
                    <p className="text-xs text-ink-muted mt-2">
                      {simulation.current.presentCount} of {simulation.current.totalConducted} classes
                    </p>
                  </div>

                  {/* Projected */}
                  <div
                    className={`p-4 rounded border ${
                      simulation.simulated.meetsThreshold
                        ? 'bg-[#EEF3EE] border-[#C6D8C9]'
                        : 'bg-[#F8ECEB] border-[#E8C5C1]'
                    }`}
                  >
                    <p className="editorial-kicker text-[10px]">Simulated Projection</p>
                    <div className="flex items-baseline space-x-1.5 mt-1">
                      <span
                        className={`font-serif text-3xl sm:text-4xl font-normal tabular-nums ${
                          simulation.simulated.meetsThreshold ? 'text-[#496653]' : 'text-[#A43E32]'
                        }`}
                      >
                        {simulation.simulated.projectedPercentage}
                      </span>
                      <span className="text-sm font-semibold opacity-70">%</span>
                    </div>
                    <p className="text-xs mt-2 font-medium flex items-center space-x-1">
                      {simulation.simulated.percentageChange >= 0 ? (
                        <span className="text-[#496653] flex items-center">
                          <TrendingUp className="w-3.5 h-3.5 mr-1" />
                          +{simulation.simulated.percentageChange}% change
                        </span>
                      ) : (
                        <span className="text-[#A43E32] flex items-center">
                          <TrendingDown className="w-3.5 h-3.5 mr-1" />
                          {simulation.simulated.percentageChange}% change
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Verdict & Guidance */}
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-ink">Institutional Standard:</span>
                    <Badge
                      variant={simulation.simulated.meetsThreshold ? 'safe' : 'critical'}
                      size="sm"
                      dot
                    >
                      {simulation.simulated.meetsThreshold
                        ? `Exceeds ${minThreshold}% Minimum Threshold`
                        : `Below ${minThreshold}% Minimum Threshold`}
                    </Badge>
                  </div>

                  <p className="text-xs text-ink-muted leading-relaxed">
                    {simulation.simulated.meetsThreshold ? (
                      <span className="text-[#496653] font-medium">
                        ✓ In this scenario, your attendance rises above the {minThreshold}% exam eligibility threshold. You will satisfy institutional requirements.
                      </span>
                    ) : (
                      <span className="text-[#A43E32] font-medium">
                        ⚠ In this scenario, your projected attendance remains at {simulation.simulated.projectedPercentage}%, below the required {minThreshold}%. You would need to attend additional classes to secure examination eligibility.
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Quick Summary Grid */}
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-center">
                  <p className="editorial-kicker text-[10px]">Future Classes</p>
                  <p className="font-serif text-2xl text-ink font-normal mt-1 tabular-nums">
                    {simulation.simulated.addedAttend + simulation.simulated.addedMiss}
                  </p>
                  <p className="text-[11px] text-ink-muted">Simulated Total</p>
                </div>

                <div className="p-4 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-center">
                  <p className="editorial-kicker text-[10px]">Simulated Total</p>
                  <p className="font-serif text-2xl text-ink font-normal mt-1 tabular-nums">
                    {simulation.simulated.projectedTotal}
                  </p>
                  <p className="text-[11px] text-ink-muted">End of Period</p>
                </div>

                <div className="p-4 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-center">
                  <p className="editorial-kicker text-[10px]">Required Delta</p>
                  <p className="font-serif text-2xl text-ink font-normal mt-1 tabular-nums">
                    {Math.max(0, (minThreshold - simulation.simulated.projectedPercentage).toFixed(1))}%
                  </p>
                  <p className="text-[11px] text-ink-muted">To Reach {minThreshold}%</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default WhatIfCalculatorPage;
