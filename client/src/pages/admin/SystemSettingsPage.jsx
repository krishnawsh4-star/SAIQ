import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import EditorialCard from '../../components/common/EditorialCard';
import Badge from '../../components/common/Badge';
import { Settings, Save, ShieldAlert, CheckCircle2, Sliders, Scale, FileText } from 'lucide-react';

export const SystemSettingsPage = () => {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.get('/settings');
      if (res.success) {
        setSettings(res.settings);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setSuccessMsg('');
      const res = await api.put('/settings', settings);
      if (res.success) {
        setSuccessMsg('Institutional policies and attendance thresholds updated successfully.');
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      alert(err.message || 'Error updating settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-ink-muted">
        <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs uppercase tracking-widest font-semibold">
          Loading Institutional Policy Framework...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#DDE1D8] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="editorial-kicker">Regulatory Governance Desk</p>
          <h2 className="font-serif text-3xl text-ink font-normal tracking-tight mt-1">
            Institutional Settings & Attendance Policies
          </h2>
          <p className="text-xs text-ink-muted mt-1 max-w-3xl">
            Configure dynamic thresholds, approved leave treatments, and exam eligibility condonation clauses without hardcoded assumptions.
          </p>
        </div>

        {successMsg && (
          <div className="px-3.5 py-1.5 bg-[#EEF3EE] border border-[#C6D8C9] text-[#496653] rounded text-xs font-semibold flex items-center space-x-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Configurable Attendance Thresholds (Correction #2) */}
        <EditorialCard
          kicker="Threshold Standards"
          title="Configurable Attendance Thresholds & Risk Boundaries"
          subtitle="Define institution-wide baseline percentages and risk tier parameters"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="editorial-kicker block mb-1">Minimum Required (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.attendanceThresholds?.minimumRequired || 75}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    attendanceThresholds: {
                      ...settings.attendanceThresholds,
                      minimumRequired: Number(e.target.value),
                    },
                  })
                }
                className="w-full text-sm font-semibold py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink tabular-nums"
                required
              />
              <p className="text-[11px] text-ink-muted mt-1">Statutory pass / exam threshold</p>
            </div>

            <div>
              <label className="editorial-kicker block mb-1">Warning Level (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.attendanceThresholds?.warningLevel || 65}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    attendanceThresholds: {
                      ...settings.attendanceThresholds,
                      warningLevel: Number(e.target.value),
                    },
                  })
                }
                className="w-full text-sm font-semibold py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink tabular-nums"
                required
              />
              <p className="text-[11px] text-ink-muted mt-1">Triggers student advisory banner</p>
            </div>

            <div>
              <label className="editorial-kicker block mb-1">Critical Shortage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.attendanceThresholds?.criticalLevel || 55}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    attendanceThresholds: {
                      ...settings.attendanceThresholds,
                      criticalLevel: Number(e.target.value),
                    },
                  })
                }
                className="w-full text-sm font-semibold py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink tabular-nums"
                required
              />
              <p className="text-[11px] text-ink-muted mt-1">Dispatches parent shortage alerts</p>
            </div>

            <div>
              <label className="editorial-kicker block mb-1">Distinction Threshold (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={settings.attendanceThresholds?.distinctionLevel || 85}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    attendanceThresholds: {
                      ...settings.attendanceThresholds,
                      distinctionLevel: Number(e.target.value),
                    },
                  })
                }
                className="w-full text-sm font-semibold py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink tabular-nums"
                required
              />
              <p className="text-[11px] text-ink-muted mt-1">Honors attendance benchmark</p>
            </div>
          </div>
        </EditorialCard>

        {/* Section 2: Approved Leave Policy Treatment (Correction #5) */}
        <EditorialCard
          kicker="Leave Accounting Policy"
          title="Approved Leave Treatment in Attendance Computations"
          subtitle="Configure how excused medical or academic leaves affect attendance percentages"
        >
          <div className="space-y-4">
            <div>
              <label className="editorial-kicker block mb-1">Leave Calculation Treatment</label>
              <select
                value={settings.leavePolicy?.approvedLeaveTreatment || 'excused_neutral'}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    leavePolicy: {
                      ...settings.leavePolicy,
                      approvedLeaveTreatment: e.target.value,
                    },
                  })
                }
                className="w-full sm:w-96 text-xs font-semibold py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink"
              >
                <option value="excused_neutral">
                  Excused Neutral: Recorded separately; does NOT count as present (Standard)
                </option>
                <option value="excused_exempt">
                  Excused Exempt: Excluded from total conducted sessions in denominator
                </option>
                <option value="excused_counted">
                  Excused Counted: Counted as attended in numerator if approved
                </option>
              </select>
              <p className="text-[11px] text-ink-muted mt-1 max-w-xl leading-relaxed">
                Notice: In accordance with academic guidelines, "Excused Neutral" preserves attendance record integrity by documenting authorized medical absences without artificially inflating physical attendance figures.
              </p>
            </div>
          </div>
        </EditorialCard>

        {/* Section 3: Exam Eligibility Policy & Consequence Clauses (Correction #2) */}
        <EditorialCard
          kicker="Statutory Declarations"
          title="Examination Eligibility Notice & Enforcement"
          subtitle="Specify whether exam condonations are enforced and customize official circular notices"
        >
          <div className="space-y-4">
            <div className="flex items-center space-x-3">
              <input
                type="checkbox"
                id="examEnforce"
                checked={settings.examEligibilityPolicy?.enforced}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    examEligibilityPolicy: {
                      ...settings.examEligibilityPolicy,
                      enforced: e.target.checked,
                    },
                  })
                }
                className="w-4 h-4 accent-[#252A26]"
              />
              <label htmlFor="examEnforce" className="text-xs font-semibold text-ink cursor-pointer">
                Enforce Examination Attendance Requirement Policy
              </label>
            </div>

            <div>
              <label className="editorial-kicker block mb-1">Official Statutory Notice Text</label>
              <textarea
                rows={3}
                value={settings.examEligibilityPolicy?.officialNotice || ''}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    examEligibilityPolicy: {
                      ...settings.examEligibilityPolicy,
                      officialNotice: e.target.value,
                    },
                  })
                }
                className="w-full text-xs py-2 px-3 bg-[#FFFFFF] border border-[#DDE1D8] rounded text-ink focus:outline-none focus:border-ink leading-relaxed"
              />
              <p className="text-[11px] text-ink-muted mt-1">
                This declaration appears on student and parent dashboards when an attendance shortage occurs.
              </p>
            </div>
          </div>
        </EditorialCard>

        {/* Save Button */}
        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#252A26] hover:bg-[#3E3932] text-canvas rounded text-xs font-semibold shadow-sm flex items-center space-x-2 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4 text-[#8B967A]" />
            <span>{saving ? 'Updating Framework...' : 'Save Institutional Policies'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default SystemSettingsPage;
