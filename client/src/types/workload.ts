export type WorkloadStatus = 'Available' | 'Optimal' | 'Overloaded';

export interface EmployeeWorkload {
  _id: string;
  name: string;
  role: string;
  skills: string[];
  skillLevel: string;
  weeklyCapacity: number;
  availability: number;
  effectiveCapacity: number;
  assignedWorkload: number;
  completedWorkload: number;
  utilization: number;
  remainingCapacity: number;
  status: WorkloadStatus;
  taskCount: number;
  activeTaskCount: number;
  tasks: Array<{
    _id: string;
    title: string;
    project: string;
    estimatedHours: number;
    priority: string;
    status: string;
    deadline: string | null;
  }>;
}

export interface TeamWorkloadSummary {
  totalCapacity: number;
  totalEffectiveCapacity: number;
  totalAssignedWorkload: number;
  totalCompletedWorkload: number;
  overallUtilization: number;
  overloadedCount: number;
  optimalCount: number;
  availableCount: number;
  unassignedWorkload: number;
  unassignedTaskCount: number;
  members: EmployeeWorkload[];
}
