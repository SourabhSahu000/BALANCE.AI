import { EmployeeWorkload } from './workload';

export interface RebalanceAction {
  taskId: string;
  taskTitle: string;
  taskPriority: string;
  estimatedHours: number;
  requiredSkills: string[];
  fromEmployeeId: string;
  fromEmployeeName: string;
  fromUtilizationBefore: number;
  fromUtilizationAfter: number;
  toEmployeeId: string;
  toEmployeeName: string;
  toUtilizationBefore: number;
  toUtilizationAfter: number;
  matchedSkills: string[];
  reason: string;
}

export interface RebalancePlan {
  isFeasible: boolean;
  statusMessage: string;
  currentSummary: {
    overloadedCount: number;
    overallUtilization: number;
    peakUtilization: number;
    peakEmployeeName: string;
    deliveryRisk: string;
    deliveryRiskScore: number;
    atRiskTasksCount: number;
  };
  proposedSummary: {
    overloadedCount: number;
    overallUtilization: number;
    peakUtilization: number;
    peakEmployeeName: string;
    deliveryRisk: string;
    deliveryRiskScore: number;
    atRiskTasksCount: number;
  };
  expectedImpact: {
    utilizationReductionPct: number;
    overloadedResolvedCount: number;
    riskScoreReduction: number;
    hoursReallocated: number;
    summary: string;
  };
  reassignments: RebalanceAction[];
  beforeMembers: EmployeeWorkload[];
  proposedMembers: EmployeeWorkload[];
}

export interface ReassignmentCandidate {
  employeeId: string;
  employeeName: string;
  role: string;
  skillLevel: string;
  currentUtilization: number;
  currentWorkload: number;
  effectiveCapacity: number;
  remainingCapacity: number;
  projectedUtilization: number;
  projectedRemainingCapacity: number;
  matchedSkills: string[];
  missingSkills: string[];
  suitabilityScore: number;
  isFeasible: boolean;
  notes: string;
}
