export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface TaskRiskAssessment {
  taskId: string;
  title: string;
  project: string;
  priority: string;
  status: string;
  estimatedHours: number;
  deadline: string | null;
  assigneeName: string;
  assigneeId: string | null;
  assigneeUtilization: number;
  assigneeStatus: string;
  riskScore: number;
  riskLevel: RiskLevel;
  riskFactors: string[];
  missingSkills: string[];
  dependencyBlockersCount: number;
  dependencyBlockers: Array<{
    _id: string;
    title: string;
    status: string;
  }>;
}

export interface ProjectDeliveryRiskSummary {
  overallRisk: RiskLevel;
  overallRiskScore: number;
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  atRiskTasksCount: number;
  criticalRiskTasksCount: number;
  overloadedMembersCount: number;
  capacityDeficitHours: number;
  unassignedTasksCount: number;
  primaryRiskFactors: string[];
  taskRisks: TaskRiskAssessment[];
}
