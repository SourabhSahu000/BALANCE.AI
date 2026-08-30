import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Play,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  UserX,
  Clock,
  Zap,
  TrendingUp,
  RotateCcw,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { simulationApi } from '../services/simulationApi';
import { teamApi } from '../services/teamApi';
import type { SimulationScenarioInput, SimulationResult } from '../types/simulation';
import type { TeamMember } from '../types/team';
import type { NavTab } from '../components/layout/Header';

interface SimulationsPageProps {
  onNavigateTab: (tab: NavTab) => void;
}

export const SimulationsPage: React.FC<SimulationsPageProps> = ({ onNavigateTab }) => {
  const [presets, setPresets] = useState<SimulationScenarioInput[]>([]);
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [selectedScenario, setSelectedScenario] = useState<SimulationScenarioInput | null>(null);
  const [simulationResult, setSimulationResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [applying, setApplying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Custom Scenario Builder States
  const [customType, setCustomType] = useState<'employee_unavailable' | 'deadline_compression' | 'task_added'>('employee_unavailable');
  const [customMemberId, setCustomMemberId] = useState<string>('');
  const [customAvailability, setCustomAvailability] = useState<number>(0);
  const [customDeadlineShift, setCustomDeadlineShift] = useState<number>(-3);

  useEffect(() => {
    const init = async () => {
      try {
        const [presetsData, membersData] = await Promise.all([
          simulationApi.getPresets().catch(() => []),
          teamApi.getAll().catch(() => []),
        ]);
        setPresets(presetsData);
        setMembers(membersData);
        if (membersData.length > 0) {
          setCustomMemberId(membersData[0]._id);
        }
        // Auto-run first preset
        if (presetsData.length > 0) {
          handleRunScenario(presetsData[0]);
        }
      } catch (err) {
        setError((err as Error).message);
      }
    };
    init();
  }, []);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 5000);
  };

  const handleRunScenario = async (scenario: SimulationScenarioInput) => {
    setLoading(true);
    setError(null);
    setSelectedScenario(scenario);
    try {
      const result = await simulationApi.runSimulation(scenario);
      setSimulationResult(result);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunCustom = () => {
    if (customType === 'employee_unavailable') {
      const mem = members.find((m) => m._id === customMemberId);
      handleRunScenario({
        type: 'employee_unavailable',
        title: `What happens if ${mem?.name || 'team member'} availability drops to ${customAvailability}%?`,
        description: `Simulates resource availability change for ${mem?.name || 'team member'}.`,
        targetEmployeeId: customMemberId,
        targetEmployeeName: mem?.name,
        newAvailability: customAvailability,
      });
    } else if (customType === 'deadline_compression') {
      handleRunScenario({
        type: 'deadline_compression',
        title: `Project deadline accelerated by ${Math.abs(customDeadlineShift)} days`,
        description: `Simulates schedule compression of ${Math.abs(customDeadlineShift)} days.`,
        deadlineShiftDays: customDeadlineShift,
      });
    } else {
      handleRunScenario({
        type: 'task_added',
        title: 'Emergency 16-hour deliverable injected',
        description: 'Simulates addition of new unplanned task.',
        additionalTask: {
          title: 'Unplanned Critical Integration Deliverable',
          estimatedHours: 16,
          priority: 'High',
          requiredSkills: ['Node.js', 'React', 'TypeScript'],
        },
      });
    }
  };

  const handleApplyFix = async () => {
    if (!simulationResult || simulationResult.recommendedAlternative.reassignments.length === 0 || applying) {
      return;
    }

    setApplying(true);
    try {
      const reassignments = simulationResult.recommendedAlternative.reassignments.map((r) => ({
        taskId: r.taskId,
        toEmployeeId: r.toEmployeeId,
      }));

      const res = await simulationApi.applyFix(reassignments);
      showNotification('success', res.message);
    } catch (err) {
      showNotification('error', (err as Error).message);
    } finally {
      setApplying(false);
    }
  };

  const getSeverityBadgeClass = (severity?: string) => {
    switch (severity) {
      case 'Critical':
      case 'High':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Low':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white rounded-xl p-6 sm:p-7 border border-[#E2E8F0] shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#D97706] animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97706]">
                Non-Destructive What-If Simulation Sandbox
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight flex items-center space-x-2">
              <Sliders className="w-6 h-6 text-[#2563EB]" />
              <span>What-If Scenario Simulation</span>
            </h2>
            <p className="text-[#64748B] text-xs sm:text-sm max-w-2xl leading-relaxed">
              Test team resilience under hypothetical disruptions (member sick leave, compressed milestones, or scope additions) without modifying your active project data until explicitly approved.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start md:self-auto flex-shrink-0">
            <span className="px-3 py-1.5 rounded-lg bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A] text-xs font-semibold">
              Live Project Safe & Isolated
            </span>
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {notification && (
        <div
          className={`p-4 rounded-xl border flex items-center space-x-3 text-xs sm:text-sm animate-in fade-in slide-in-from-top-2 duration-200 ${
            notification.type === 'success'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
              : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#DC2626]'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <span className="font-semibold">{notification.message}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] flex items-start justify-between text-xs sm:text-sm">
          <div className="flex items-start space-x-2">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Simulation Error</p>
              <p className="text-xs text-[#991B1B] mt-0.5">{error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Preset Scenario Cards */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
          Pre-Configured Scenarios:
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {presets.map((preset, idx) => {
            const isSelected = selectedScenario?.title === preset.title;
            return (
              <button
                key={idx}
                onClick={() => handleRunScenario(preset)}
                disabled={loading}
                className={`p-4 rounded-xl border text-left transition-all shadow-xs flex flex-col justify-between space-y-2 ${
                  isSelected
                    ? 'border-[#2563EB] bg-[#EFF6FF]/40 ring-2 ring-[#2563EB]/20'
                    : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-1.5 text-xs font-semibold text-[#2563EB]">
                    {preset.type === 'employee_unavailable' ? (
                      <UserX className="w-3.5 h-3.5 text-[#DC2626]" />
                    ) : preset.type === 'deadline_compression' ? (
                      <Clock className="w-3.5 h-3.5 text-[#D97706]" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 text-[#2563EB]" />
                    )}
                    <span className="capitalize">{preset.type.replace('_', ' ')}</span>
                  </div>
                  <h4 className="font-bold text-xs sm:text-sm text-[#0F172A] line-clamp-2">
                    {preset.title}
                  </h4>
                  <p className="text-[11px] text-[#64748B] line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="pt-2 flex items-center justify-between text-[11px] font-semibold text-[#2563EB]">
                  <span>{isSelected ? 'Active Simulation' : 'Run Scenario'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Custom Scenario Builder */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#0F172A] flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-[#2563EB]" />
            <span>Custom Scenario Builder</span>
          </h3>
          <span className="text-xs text-[#64748B]">Adjust parameters to simulate specific risks</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {/* Disruption Type */}
          <div className="space-y-1">
            <label className="font-semibold text-[#475569]">Disruption Type</label>
            <select
              value={customType}
              onChange={(e) => setCustomType(e.target.value as any)}
              className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            >
              <option value="employee_unavailable">Team Member Availability Shift</option>
              <option value="deadline_compression">Deadline Milestone Acceleration</option>
              <option value="task_added">Inject Unplanned High-Priority Task</option>
            </select>
          </div>

          {/* Target Member (if applicable) */}
          {customType === 'employee_unavailable' && (
            <>
              <div className="space-y-1">
                <label className="font-semibold text-[#475569]">Select Team Member</label>
                <select
                  value={customMemberId}
                  onChange={(e) => setCustomMemberId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                >
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#475569]">New Availability: {customAvailability}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="10"
                  value={customAvailability}
                  onChange={(e) => setCustomAvailability(Number(e.target.value))}
                  className="w-full accent-[#2563EB] mt-2"
                />
              </div>
            </>
          )}

          {customType === 'deadline_compression' && (
            <div className="space-y-1 sm:col-span-2">
              <label className="font-semibold text-[#475569]">Advance Deadlines by: {Math.abs(customDeadlineShift)} Days</label>
              <input
                type="range"
                min="-10"
                max="-1"
                step="1"
                value={customDeadlineShift}
                onChange={(e) => setCustomDeadlineShift(Number(e.target.value))}
                className="w-full accent-[#D97706] mt-2"
              />
            </div>
          )}

          {customType === 'task_added' && (
            <div className="space-y-1 sm:col-span-2 text-[#64748B] flex items-center pt-5">
              <span>Adds 16h unplanned critical deliverable to backlog</span>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            onClick={handleRunCustom}
            disabled={loading}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors disabled:opacity-50 shadow-xs"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Simulate Custom Scenario</span>
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-10 text-center text-[#64748B] text-sm shadow-xs flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#2563EB]" />
          <p>Simulating hypothetical constraints and calculating alternative reallocation...</p>
        </div>
      )}

      {/* Simulation Results Display */}
      {simulationResult && !loading && (
        <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          {/* Calculated Impact Card */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">Simulated Scenario:</span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-bold border ${getSeverityBadgeClass(simulationResult.simulatedImpact.severityLevel)}`}>
                    {simulationResult.simulatedImpact.severityLevel} Severity
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F172A] mt-1">
                  {simulationResult.scenario.title}
                </h3>
              </div>
            </div>

            {/* Impact Notes List */}
            <div className="space-y-2 bg-[#F8FAFC] p-4 rounded-lg border border-[#E2E8F0]">
              <p className="text-xs font-bold text-[#0F172A]">Calculated Operational Shock:</p>
              <div className="space-y-1">
                {simulationResult.simulatedImpact.impactNotes.map((note, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs text-[#334155]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#DC2626] mt-1.5 flex-shrink-0"></span>
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Baseline vs. Simulated Impact Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {/* Metric 1: Delivery Risk */}
              <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5]/60 space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#991B1B]">Delivery Risk Impact</p>
                <div className="flex items-center space-x-2 text-sm font-bold text-[#DC2626]">
                  <span>{simulationResult.baseline.deliveryRisk} ({simulationResult.baseline.deliveryRiskScore})</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                  <span>{simulationResult.simulatedImpact.deliveryRisk} ({simulationResult.simulatedImpact.deliveryRiskScore})</span>
                </div>
                <p className="text-[10px] text-[#991B1B]">
                  +{simulationResult.simulatedImpact.deliveryRiskScore - simulationResult.baseline.deliveryRiskScore} pts risk spike
                </p>
              </div>

              {/* Metric 2: Orphaned Workload */}
              <div className="p-3.5 rounded-lg bg-[#FEF3C7] border border-[#FDE68A] space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#92400E]">Orphaned Deliverables</p>
                <p className="text-base font-bold text-[#92400E]">
                  {simulationResult.simulatedImpact.orphanedHours} hrs
                </p>
                <p className="text-[10px] text-[#92400E]">
                  Across {simulationResult.simulatedImpact.affectedTasksCount} active deliverable(s)
                </p>
              </div>

              {/* Metric 3: Team Utilization Shift */}
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">Team Utilization Shift</p>
                <div className="flex items-center space-x-2 text-sm font-bold text-[#0F172A]">
                  <span>{simulationResult.baseline.overallUtilization}%</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
                  <span className="text-[#DC2626]">{simulationResult.simulatedImpact.overallUtilization}%</span>
                </div>
                <p className="text-[10px] text-[#64748B]">
                  Available bandwidth compressed
                </p>
              </div>

              {/* Metric 4: Mitigation Feasibility */}
              <div className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#166534]">Mitigation Feasibility</p>
                <p className="text-base font-bold text-[#16A34A]">
                  {simulationResult.recommendedAlternative.isSolvable ? 'Feasible Fix Found' : 'Capacity Deficit'}
                </p>
                <p className="text-[10px] text-[#166534]">
                  {simulationResult.recommendedAlternative.reassignments.length} reallocations identified
                </p>
              </div>
            </div>
          </div>

          {/* AI Alternative Mitigation Strategy Card */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                  <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                    Recommended Alternative Reallocation Plan
                  </h3>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {simulationResult.recommendedAlternative.summary}
                </p>
              </div>

              <div className="flex items-center space-x-2 self-start sm:self-auto">
                {simulationResult.recommendedAlternative.reassignments.length > 0 && (
                  <button
                    onClick={handleApplyFix}
                    disabled={applying}
                    className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors disabled:opacity-50 shadow-xs"
                  >
                    {applying ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Applying...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Apply Fix</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  onClick={() => {
                    setSimulationResult(null);
                    setSelectedScenario(null);
                    showNotification('success', 'Simulation discarded. No changes were made to your project data.');
                  }}
                  disabled={applying}
                  className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Discard Simulation</span>
                </button>
              </div>
            </div>

            {simulationResult.recommendedAlternative.reassignments.length > 0 ? (
              <div className="divide-y divide-[#E2E8F0]">
                {simulationResult.recommendedAlternative.reassignments.map((action, idx) => (
                  <div key={idx} className="p-4 sm:p-5 hover:bg-[#F8FAFC]/50 transition-colors space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="w-5 h-5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <h4 className="font-bold text-xs sm:text-sm text-[#0F172A]">{action.taskTitle}</h4>
                      </div>
                      <span className="text-xs font-semibold text-[#475569]">{action.estimatedHours} hrs</span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="text-[#64748B]">From: <strong className="text-[#0F172A]">{action.fromEmployeeName}</strong></span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <span className="text-[#64748B]">To: <strong className="text-[#2563EB]">{action.toEmployeeName}</strong></span>
                        <span className="text-[11px] text-[#16A34A] font-semibold">({action.projectedUtilization}% post-utilization)</span>
                      </div>

                      <div className="flex items-center space-x-1.5 flex-wrap">
                        {action.matchedSkills.map((s, sIdx) => (
                          <span key={sIdx} className="px-2 py-0.5 rounded text-[10px] bg-[#F0FDF4] text-[#16A34A] border border-[#DCFCE7] font-medium">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <p className="text-xs text-[#64748B] italic">
                      {action.reason}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-xs text-[#64748B]">
                No emergency task reallocations are necessary for this scenario parameter.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
