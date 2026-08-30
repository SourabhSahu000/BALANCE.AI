import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Users,
  CheckSquare,
  Clock,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  TrendingUp,
  ShieldAlert,
  Zap,
  Sparkles,
  GitCompare,
  Sliders,
} from 'lucide-react';
import type { TeamWorkloadSummary } from '../types/workload';
import type { ProjectDeliveryRiskSummary, TaskRiskAssessment } from '../types/risk';
import type { DashboardAIInsight } from '../types/ai';
import type { NavTab } from '../components/layout/Header';
import { workloadApi } from '../services/workloadApi';
import { riskApi } from '../services/riskApi';
import { aiApi } from '../services/aiApi';

interface OverviewPageProps {
  onNavigateTab?: (tab: NavTab) => void;
  onNavigateToTeam: () => void;
  onNavigateToTasks: () => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  onNavigateTab,
  onNavigateToTeam,
  onNavigateToTasks,
}) => {
  const [workload, setWorkload] = useState<TeamWorkloadSummary | null>(null);
  const [riskSummary, setRiskSummary] = useState<ProjectDeliveryRiskSummary | null>(null);
  const [aiInsight, setAiInsight] = useState<DashboardAIInsight | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIntelligenceData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [wlData, riskData, insightData] = await Promise.all([
        workloadApi.getTeamWorkload(),
        riskApi.getProjectDeliveryRisk(),
        aiApi.getExecutiveInsights().catch(() => null),
      ]);
      setWorkload(wlData);
      setRiskSummary(riskData);
      setAiInsight(insightData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIntelligenceData();
  }, [fetchIntelligenceData]);

  const getRiskBadgeClass = (level?: string) => {
    switch (level) {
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

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'Overloaded':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Optimal':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Available':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome & Navigation Header */}
      <div className="bg-white rounded-xl p-6 sm:p-7 border border-[#E2E8F0] shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#16A34A]">
                Deterministic Workload Intelligence
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">
              Executive Workload & Risk Overview
            </h2>
            <p className="text-[#64748B] text-xs sm:text-sm max-w-2xl leading-relaxed">
              Real-time resource capacity utilization, bottleneck detection, and delivery risk analysis derived directly from active project data.
            </p>
          </div>

          <div className="flex items-center space-x-2 self-start md:self-auto flex-shrink-0 flex-wrap gap-y-2">
            <button
              onClick={fetchIntelligenceData}
              disabled={loading}
              className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            {onNavigateTab && (
              <button
                onClick={() => onNavigateTab('ai')}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] text-xs font-semibold hover:bg-[#DBEAFE] transition-colors shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI</span>
              </button>
            )}
            {onNavigateTab && (
              <button
                onClick={() => onNavigateTab('rebalance')}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors shadow-xs"
              >
                <GitCompare className="w-3.5 h-3.5" />
                <span>Rebalance</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* AI Key Insights Banner Widget */}
      {aiInsight && (
        <div className="bg-white rounded-xl border border-[#DBEAFE] p-5 shadow-xs relative overflow-hidden bg-gradient-to-r from-white via-[#F8FAFC] to-[#EFF6FF]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 rounded-md bg-[#2563EB] text-white flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                  Key AI Workload Insight
                </h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    aiInsight.severity === 'high'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : aiInsight.severity === 'medium'
                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  {aiInsight.severity === 'high' ? 'Action Required' : aiInsight.severity === 'medium' ? 'Attention' : 'Healthy'}
                </span>
              </div>

              <h4 className="text-sm sm:text-base font-bold text-[#0F172A]">
                {aiInsight.headline}
              </h4>

              <p className="text-xs text-[#475569] leading-relaxed max-w-3xl">
                {aiInsight.summary} <strong className="text-[#0F172A] font-semibold">{aiInsight.recommendedAction}</strong>
              </p>
            </div>

            {onNavigateTab && (
              <div className="flex items-center space-x-2 flex-shrink-0 self-start sm:self-center">
                <button
                  onClick={() => onNavigateTab('ai')}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] shadow-xs"
                >
                  Ask Details
                </button>
                {aiInsight.rebalanceAvailable && (
                  <button
                    onClick={() => onNavigateTab('rebalance')}
                    className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] shadow-xs inline-flex items-center space-x-1"
                  >
                    <span>View Rebalance</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] flex items-start justify-between text-xs sm:text-sm">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load workload intelligence</p>
              <p className="text-xs text-[#991B1B] mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchIntelligenceData}
            className="px-3 py-1 rounded-lg bg-white border border-[#FCA5A5] text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && !workload && (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-12 text-center text-[#64748B] text-sm shadow-xs flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#2563EB]" />
          <p>Calculating live capacity utilization and delivery risk metrics...</p>
        </div>
      )}

      {/* Main Intelligence Grid */}
      {workload && riskSummary && (
        <>
          {/* Top 4 Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Overall Delivery Risk */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Delivery Risk
                </p>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="text-2xl font-bold text-[#0F172A]">
                    {riskSummary.overallRisk}
                  </span>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${getRiskBadgeClass(
                      riskSummary.overallRisk
                    )}`}
                  >
                    {riskSummary.overallRiskScore}/100
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {riskSummary.atRiskTasksCount} at-risk deliverables
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  riskSummary.overallRisk === 'High'
                    ? 'bg-[#FEF2F2] text-[#DC2626]'
                    : riskSummary.overallRisk === 'Medium'
                    ? 'bg-[#FEF3C7] text-[#D97706]'
                    : 'bg-[#F0FDF4] text-[#16A34A]'
                }`}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 2: Team Utilization */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Team Utilization
                </p>
                <p className="text-2xl font-bold text-[#0F172A] mt-1">
                  {workload.overallUtilization}%
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {workload.totalAssignedWorkload}h active / {workload.totalEffectiveCapacity}h cap
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 3: Overloaded Members */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Overloaded Members
                </p>
                <p className="text-2xl font-bold text-[#0F172A] mt-1">
                  {workload.overloadedCount}
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {workload.overloadedCount > 0
                    ? `${riskSummary.capacityDeficitHours}h capacity deficit`
                    : 'All members within capacity'}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                  workload.overloadedCount > 0
                    ? 'bg-[#FEF2F2] text-[#DC2626]'
                    : 'bg-[#F0FDF4] text-[#16A34A]'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 4: Available Capacity Pool */}
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Available Bandwidth
                </p>
                <p className="text-2xl font-bold text-[#0F172A] mt-1">
                  {workload.availableCount}{' '}
                  <span className="text-xs font-normal text-[#64748B]">members</span>
                </p>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {workload.optimalCount} optimal, {workload.availableCount} with surplus
                </p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Primary Systemic Risk Alerts */}
          {riskSummary.primaryRiskFactors && riskSummary.primaryRiskFactors.length > 0 && (
            <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs space-y-3">
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-[#D97706]" />
                <h3 className="text-sm font-bold text-[#0F172A]">Systemic Risk Signals</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {riskSummary.primaryRiskFactors.map((factor, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-start space-x-2.5 text-xs text-[#334155]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mt-1.5 flex-shrink-0"></span>
                    <span>{factor}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Team Workload Distribution Table */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
            <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                  Team Workload Distribution
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Individual capacity utilization and active task load breakdown.
                </p>
              </div>
              <button
                onClick={onNavigateToTeam}
                className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center space-x-1"
              >
                <span>View Full Roster</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="py-3 px-5">Team Member</th>
                    <th className="py-3 px-5">Active Tasks</th>
                    <th className="py-3 px-5">Assigned / Effective Cap</th>
                    <th className="py-3 px-5">Utilization</th>
                    <th className="py-3 px-5">Remaining</th>
                    <th className="py-3 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-sm">
                  {workload.members.map((member) => (
                    <tr key={member._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-xs text-[#0F172A]">{member.name}</p>
                        <p className="text-[11px] text-[#64748B]">{member.role}</p>
                      </td>

                      <td className="py-3.5 px-5">
                        <span className="text-xs font-medium text-[#0F172A]">
                          {member.activeTaskCount} tasks
                        </span>
                      </td>

                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {member.assignedWorkload}h
                        </span>
                        <span className="text-xs text-[#64748B] ml-1">
                          / {member.effectiveCapacity}h
                        </span>
                      </td>

                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          <div className="w-20 bg-[#F1F5F9] rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                member.utilization > 100
                                  ? 'bg-[#DC2626]'
                                  : member.utilization >= 80
                                  ? 'bg-[#16A34A]'
                                  : 'bg-[#2563EB]'
                              }`}
                              style={{ width: `${Math.min(member.utilization, 100)}%` }}
                            ></div>
                          </div>
                          <span className="text-xs font-semibold text-[#0F172A]">
                            {member.utilization}%
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            member.remainingCapacity < 0
                              ? 'text-[#DC2626] font-semibold'
                              : 'text-[#16A34A]'
                          }`}
                        >
                          {member.remainingCapacity > 0 ? `+${member.remainingCapacity}h` : `${member.remainingCapacity}h`}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getStatusBadgeClass(
                            member.status
                          )}`}
                        >
                          {member.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Critical & High Risk Deliverables Table */}
          {riskSummary.taskRisks && riskSummary.taskRisks.filter((t) => t.status !== 'Completed').length > 0 && (
            <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
              <div className="p-5 border-b border-[#E2E8F0] flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#0F172A]">
                    Deliverable Risk Assessments
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Calculated risk levels, deadline proximity, and dependency blockers.
                  </p>
                </div>
                <button
                  onClick={onNavigateToTasks}
                  className="text-xs font-semibold text-[#2563EB] hover:underline inline-flex items-center space-x-1"
                >
                  <span>View All Tasks</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {riskSummary.taskRisks
                  .filter((t) => t.status !== 'Completed')
                  .slice(0, 5)
                  .map((taskRisk) => (
                    <div key={taskRisk.taskId} className="p-4 sm:p-5 hover:bg-[#F8FAFC]/60 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${getRiskBadgeClass(
                              taskRisk.riskLevel
                            )}`}
                          >
                            {taskRisk.riskLevel} Risk ({taskRisk.riskScore}/100)
                          </span>
                          <h4 className="font-semibold text-xs sm:text-sm text-[#0F172A]">
                            {taskRisk.title}
                          </h4>
                        </div>

                        <div className="flex items-center space-x-2 text-xs text-[#64748B]">
                          <span>{taskRisk.project}</span>
                          <span>&bull;</span>
                          <span>{taskRisk.assigneeName}</span>
                          <span>&bull;</span>
                          <span>{taskRisk.estimatedHours} hrs</span>
                        </div>
                      </div>

                      {/* Risk Factors List */}
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {taskRisk.riskFactors.map((factor, fIdx) => (
                          <span
                            key={fIdx}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]"
                          >
                            <span className="w-1 h-1 rounded-full bg-[#64748B]"></span>
                            <span>{factor}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
