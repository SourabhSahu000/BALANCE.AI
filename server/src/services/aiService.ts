import { askAIAgent, AIResponsePayload } from './aiAgent.js';
import * as workloadService from './workloadService.js';
import * as riskService from './riskService.js';
import * as rebalanceService from './rebalanceService.js';

export interface DashboardAIInsight {
  headline: string;
  severity: 'low' | 'medium' | 'high';
  summary: string;
  recommendedAction: string;
  rebalanceAvailable: boolean;
  overloadedMemberNames: string[];
  metrics: {
    overloadedCount: number;
    teamUtilization: number;
    deliveryRisk: string;
    deliveryRiskScore: number;
  };
}

export const getAIExecutiveInsights = async (): Promise<DashboardAIInsight> => {
  const [teamWl, deliveryRisk, rebalancePlan] = await Promise.all([
    workloadService.calculateTeamWorkload(),
    riskService.calculateProjectDeliveryRisk(),
    rebalanceService.optimizeWorkload(),
  ]);

  const overloaded = teamWl.members.filter((m) => m.status === 'Overloaded');
  const overloadedNames = overloaded.map((m) => m.name);

  if (overloaded.length > 0) {
    return {
      headline: `${overloaded.length} Workload Imbalance(s) Detected`,
      severity: 'high',
      summary: `${overloadedNames.join(', ')} is currently operating above capacity (${overloaded[0]?.utilization}% utilization). High delivery risk on assigned deliverables.`,
      recommendedAction: rebalancePlan.reassignments.length > 0
        ? `Reassign ${rebalancePlan.reassignments.length} task(s) to reduce peak utilization to ${rebalancePlan.proposedSummary.peakUtilization}%.`
        : 'Adjust project scope or redistribute unassigned backlog items.',
      rebalanceAvailable: rebalancePlan.reassignments.length > 0,
      overloadedMemberNames: overloadedNames,
      metrics: {
        overloadedCount: teamWl.overloadedCount,
        teamUtilization: teamWl.overallUtilization,
        deliveryRisk: deliveryRisk.overallRisk,
        deliveryRiskScore: deliveryRisk.overallRiskScore,
      },
    };
  }

  if (deliveryRisk.overallRisk === 'High' || deliveryRisk.overallRisk === 'Medium') {
    return {
      headline: `Delivery Bottlenecks Detected (${deliveryRisk.atRiskTasksCount} at-risk deliverables)`,
      severity: 'medium',
      summary: `Team capacity is stable, but prerequisite dependencies or approaching deadlines create schedule pressure.`,
      recommendedAction: 'Resolve dependency blockers or reallocate upcoming deliverables.',
      rebalanceAvailable: false,
      overloadedMemberNames: [],
      metrics: {
        overloadedCount: 0,
        teamUtilization: teamWl.overallUtilization,
        deliveryRisk: deliveryRisk.overallRisk,
        deliveryRiskScore: deliveryRisk.overallRiskScore,
      },
    };
  }

  return {
    headline: 'Team Workload & Capacity Balanced',
    severity: 'low',
    summary: `All ${teamWl.members.length} team members operate within capacity limits (${teamWl.overallUtilization}% overall utilization). No critical delivery risks detected.`,
    recommendedAction: 'Project velocity and resource bandwidth are optimal.',
    rebalanceAvailable: false,
    overloadedMemberNames: [],
    metrics: {
      overloadedCount: 0,
      teamUtilization: teamWl.overallUtilization,
      deliveryRisk: 'Low',
      deliveryRiskScore: deliveryRisk.overallRiskScore,
    },
  };
};

export { askAIAgent };
