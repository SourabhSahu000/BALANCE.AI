export type ScenarioType =
  | 'employee_unavailable'
  | 'capacity_change'
  | 'deadline_compression'
  | 'task_added';

export interface SimulationScenarioInput {
  type: ScenarioType;
  title: string;
  description?: string;
  targetEmployeeId?: string;
  targetEmployeeName?: string;
  newAvailability?: number;
  newCapacity?: number;
  deadlineShiftDays?: number;
  additionalTask?: {
    title: string;
    estimatedHours: number;
    priority: string;
    requiredSkills: string[];
  };
}

export interface SimulationResult {
  scenario: SimulationScenarioInput;
  baseline: {
    overloadedCount: number;
    overallUtilization: number;
    peakUtilization: number;
    peakEmployeeName: string;
    deliveryRisk: string;
    deliveryRiskScore: number;
    activeTasksCount: number;
    totalEffectiveCapacity: number;
  };
  simulatedImpact: {
    overloadedCount: number;
    overallUtilization: number;
    peakUtilization: number;
    peakEmployeeName: string;
    deliveryRisk: string;
    deliveryRiskScore: number;
    affectedTasksCount: number;
    orphanedHours: number;
    capacityDeficitHours: number;
    severityLevel: 'Low' | 'Medium' | 'High' | 'Critical';
    impactNotes: string[];
  };
  recommendedAlternative: {
    isSolvable: boolean;
    summary: string;
    reassignments: Array<{
      taskId: string;
      taskTitle: string;
      estimatedHours: number;
      fromEmployeeName: string;
      toEmployeeId: string;
      toEmployeeName: string;
      projectedUtilization: number;
      matchedSkills: string[];
      reason: string;
    }>;
    postFixUtilization: number;
    postFixDeliveryRisk: string;
  };
}
