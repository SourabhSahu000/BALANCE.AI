import React, { useState, useEffect, useCallback } from 'react';
import {
  GitCompare,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Zap,
  ShieldCheck,
  TrendingDown,
  UserCheck,
  Layers,
  ArrowRightLeft,
  AlertCircle,
} from 'lucide-react';
import { rebalanceApi } from '../services/rebalanceApi';
import type { RebalancePlan } from '../types/rebalance';
import type { NavTab } from '../components/layout/Header';

interface RebalancePageProps {
  onNavigateTab: (tab: NavTab) => void;
}

export const RebalancePage: React.FC<RebalancePageProps> = ({ onNavigateTab }) => {
  const [plan, setPlan] = useState<RebalancePlan | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [applying, setApplying] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [protectCritical, setProtectCritical] = useState<boolean>(true);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fetchPlan = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await rebalanceApi.getPlan(protectCritical);
      setPlan(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [protectCritical]);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 5000);
  };

  const handleApplyRebalance = async () => {
    if (!plan || plan.reassignments.length === 0 || applying) return;

    setApplying(true);
    try {
      const payload = plan.reassignments.map((r) => ({
        taskId: r.taskId,
        toEmployeeId: r.toEmployeeId,
      }));

      const res = await rebalanceApi.applyRebalance(payload);
      showNotification('success', res.message);
      // Refetch updated plan
      await fetchPlan();
    } catch (err) {
      showNotification('error', (err as Error).message);
    } finally {
      setApplying(false);
    }
  };

  const getRiskBadgeClass = (level?: string) => {
    switch (level) {
      case 'High':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Medium':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Low':
      case 'Optimal':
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
              <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
                Deterministic Task Redistribution Engine
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight flex items-center space-x-2">
              <GitCompare className="w-6 h-6 text-[#2563EB]" />
              <span>Workload Rebalancing & Before/After</span>
            </h2>
            <p className="text-[#64748B] text-xs sm:text-sm max-w-2xl leading-relaxed">
              Eliminate team burnout and bottleneck overloads by reallocating deliverables based on verified skill matching, capacity headroom, and delivery deadlines.
            </p>
          </div>

          <div className="flex items-center space-x-2.5 self-start md:self-auto flex-shrink-0">
            <button
              onClick={fetchPlan}
              disabled={loading || applying}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Recalculate</span>
            </button>

            {plan && plan.reassignments.length > 0 && (
              <button
                onClick={handleApplyRebalance}
                disabled={applying || loading}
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
                    <span>Apply Rebalancing ({plan.reassignments.length})</span>
                  </>
                )}
              </button>
            )}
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
              <p className="font-semibold">Unable to generate rebalance plan</p>
              <p className="text-xs text-[#991B1B] mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchPlan}
            className="px-3 py-1 rounded-lg bg-white border border-[#FCA5A5] text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !plan && (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-12 text-center text-[#64748B] text-sm shadow-xs flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#2563EB]" />
          <p>Calculating optimal capacity redistribution and skill matching...</p>
        </div>
      )}

      {plan && (
        <>
          {/* Executive Summary Card */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-[#D97706]" />
                <h3 className="text-sm font-bold text-[#0F172A]">Rebalance Status & Impact Assessment</h3>
              </div>
              <span
                className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                  plan.isFeasible
                    ? 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]'
                    : plan.reassignments.length > 0
                    ? 'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]'
                    : 'bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0]'
                }`}
              >
                {plan.isFeasible ? 'Optimal Fix Available' : plan.reassignments.length > 0 ? 'Partial Rebalance' : 'Balanced'}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
              {plan.expectedImpact.summary}
            </p>

            {/* Top 4 Before vs After KPI Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              {/* Metric 1: Peak Utilization */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Peak Member Utilization</p>
                <div className="flex items-center space-x-2 text-base font-bold text-[#0F172A]">
                  <span className="text-[#DC2626] line-through">{plan.currentSummary.peakUtilization}%</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
                  <span className="text-[#16A34A]">{plan.proposedSummary.peakUtilization}%</span>
                </div>
                <p className="text-[11px] text-[#16A34A] font-semibold">
                  -{plan.expectedImpact.utilizationReductionPct}% peak reduction
                </p>
              </div>

              {/* Metric 2: Overloaded Members */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Overloaded Members</p>
                <div className="flex items-center space-x-2 text-base font-bold text-[#0F172A]">
                  <span className="text-[#DC2626]">{plan.currentSummary.overloadedCount}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
                  <span className="text-[#16A34A]">{plan.proposedSummary.overloadedCount}</span>
                </div>
                <p className="text-[11px] text-[#64748B]">
                  {plan.expectedImpact.overloadedResolvedCount} bottleneck(s) resolved
                </p>
              </div>

              {/* Metric 3: Project Delivery Risk */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Project Delivery Risk</p>
                <div className="flex items-center space-x-2 text-base font-bold text-[#0F172A]">
                  <span className={`px-1.5 py-0.5 rounded text-[11px] border ${getRiskBadgeClass(plan.currentSummary.deliveryRisk)}`}>
                    {plan.currentSummary.deliveryRisk} ({plan.currentSummary.deliveryRiskScore})
                  </span>
                  <ArrowRight className="w-3 h-3 text-[#64748B]" />
                  <span className={`px-1.5 py-0.5 rounded text-[11px] border ${getRiskBadgeClass(plan.proposedSummary.deliveryRisk)}`}>
                    {plan.proposedSummary.deliveryRisk} ({plan.proposedSummary.deliveryRiskScore})
                  </span>
                </div>
                <p className="text-[11px] text-[#16A34A] font-semibold">
                  -{plan.expectedImpact.riskScoreReduction} risk score reduction
                </p>
              </div>

              {/* Metric 4: Hours Reallocated */}
              <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">Hours Reallocated</p>
                <p className="text-xl font-bold text-[#0F172A]">
                  {plan.expectedImpact.hoursReallocated} <span className="text-xs font-normal text-[#64748B]">hrs</span>
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Across {plan.reassignments.length} deliverable(s)
                </p>
              </div>
            </div>
          </div>

          {/* Member-by-Member Before vs After Utilization Breakdown */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0]">
              <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                Member Capacity Utilization: Before vs. Proposed
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Individual workload delta comparison following recommended task reassignments.
              </p>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {plan.beforeMembers.map((before) => {
                const proposed = plan.proposedMembers.find((p) => p._id === before._id) || before;
                const utilDiff = Math.round((proposed.utilization - before.utilization) * 10) / 10;
                const hoursDiff = proposed.assignedWorkload - before.assignedWorkload;

                return (
                  <div key={before._id} className="p-4 sm:p-5 hover:bg-[#F8FAFC]/50 transition-colors">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="font-semibold text-xs sm:text-sm text-[#0F172A]">{before.name}</h4>
                          <span className="text-[11px] text-[#64748B]">({before.role})</span>
                        </div>
                        <p className="text-[11px] text-[#64748B]">
                          Effective Capacity: {before.effectiveCapacity}h/week
                        </p>
                      </div>

                      <div className="flex items-center space-x-3 text-xs">
                        <div className="text-right">
                          <span className="text-[#64748B]">Current: </span>
                          <span className="font-semibold text-[#0F172A]">{before.utilization}% ({before.assignedWorkload}h)</span>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                        <div className="text-right">
                          <span className="text-[#64748B]">Proposed: </span>
                          <span className="font-bold text-[#2563EB]">{proposed.utilization}% ({proposed.assignedWorkload}h)</span>
                        </div>
                        {utilDiff !== 0 && (
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                              utilDiff < 0
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}
                          >
                            {utilDiff > 0 ? `+${utilDiff}%` : `${utilDiff}%`} ({hoursDiff > 0 ? `+${hoursDiff}h` : `${hoursDiff}h`})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar Comparison */}
                    <div className="space-y-1.5">
                      {/* Before Bar */}
                      <div className="flex items-center space-x-2 text-[11px]">
                        <span className="w-14 text-[#64748B] flex-shrink-0">Current:</span>
                        <div className="flex-1 bg-[#F1F5F9] rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              before.utilization > 100
                                ? 'bg-[#DC2626]'
                                : before.utilization >= 80
                                ? 'bg-[#16A34A]'
                                : 'bg-[#2563EB]'
                            }`}
                            style={{ width: `${Math.min(before.utilization, 100)}%` }}
                          ></div>
                        </div>
                        <span className="w-12 text-right font-medium text-[#475569]">{before.utilization}%</span>
                      </div>

                      {/* Proposed Bar */}
                      <div className="flex items-center space-x-2 text-[11px]">
                        <span className="w-14 text-[#2563EB] font-semibold flex-shrink-0">Proposed:</span>
                        <div className="flex-1 bg-[#F1F5F9] rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              proposed.utilization > 100
                                ? 'bg-[#DC2626]'
                                : proposed.utilization >= 80
                                ? 'bg-[#16A34A]'
                                : 'bg-[#2563EB]'
                            }`}
                            style={{ width: `${Math.min(proposed.utilization, 100)}%` }}
                          ></div>
                        </div>
                        <span className="w-12 text-right font-bold text-[#2563EB]">{proposed.utilization}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recommended Task Changes Cards */}
          {plan.reassignments.length > 0 ? (
            <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden space-y-0">
              <div className="p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                    Recommended Task Reallocations ({plan.reassignments.length})
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Strategic assignments verified for skill match, capacity safety, and dependency alignment.
                  </p>
                </div>

                <button
                  onClick={handleApplyRebalance}
                  disabled={applying || loading}
                  className="self-start sm:self-auto inline-flex items-center space-x-1.5 px-4 py-2 rounded-lg bg-[#16A34A] text-white text-xs font-semibold hover:bg-[#15803D] transition-colors disabled:opacity-50 shadow-xs"
                >
                  {applying ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Applying...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Commit Rebalancing</span>
                    </>
                  )}
                </button>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {plan.reassignments.map((action, idx) => (
                  <div key={action.taskId || idx} className="p-5 hover:bg-[#F8FAFC]/50 transition-colors space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="w-5 h-5 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <h4 className="font-bold text-xs sm:text-sm text-[#0F172A]">
                          {action.taskTitle}
                        </h4>
                      </div>

                      <div className="flex items-center space-x-2 text-xs text-[#64748B]">
                        <span className="px-2 py-0.5 rounded bg-[#F1F5F9] font-medium text-[#475569]">
                          {action.estimatedHours} hrs
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-semibold border border-[#FDE68A]">
                          {action.taskPriority} Priority
                        </span>
                      </div>
                    </div>

                    {/* Reassignment Flow Banner */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F8FAFC] p-3.5 rounded-lg border border-[#E2E8F0] text-xs">
                      {/* From Member */}
                      <div className="flex items-center justify-between p-2.5 bg-white rounded border border-[#E2E8F0]">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Reassign From</p>
                          <p className="font-bold text-xs text-[#0F172A] mt-0.5">{action.fromEmployeeName}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-[#DC2626] font-semibold">{action.fromUtilizationBefore}%</span>
                          <span className="text-[11px] text-[#64748B]"> → </span>
                          <span className="text-[11px] text-[#16A34A] font-bold">{action.fromUtilizationAfter}%</span>
                        </div>
                      </div>

                      {/* To Member */}
                      <div className="flex items-center justify-between p-2.5 bg-white rounded border border-[#E2E8F0]">
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">Reassign To</p>
                          <p className="font-bold text-xs text-[#2563EB] mt-0.5">{action.toEmployeeName}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[11px] text-[#64748B]">{action.toUtilizationBefore}%</span>
                          <span className="text-[11px] text-[#64748B]"> → </span>
                          <span className="text-[11px] text-[#2563EB] font-bold">{action.toUtilizationAfter}%</span>
                        </div>
                      </div>
                    </div>

                    {/* Skills Matched & Rationale */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <span className="text-[11px] font-semibold text-[#64748B]">Skills Matched:</span>
                        {action.matchedSkills.map((skill, sIdx) => (
                          <span
                            key={sIdx}
                            className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#F0FDF4] text-[#16A34A] border border-[#DCFCE7]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>

                      <p className="text-xs text-[#64748B] italic">
                        {action.reason}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-10 text-center shadow-xs space-y-2">
              <ShieldCheck className="w-10 h-10 text-[#16A34A] mx-auto" />
              <h3 className="text-base font-bold text-[#0F172A]">Workload is Balanced</h3>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">
                No active team members are overloaded. All deliverables are safely allocated within weekly capacity thresholds.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
