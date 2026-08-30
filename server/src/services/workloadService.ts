import * as teamService from './teamService.js';
import * as taskService from './taskService.js';

export type WorkloadStatus = 'Available' | 'Optimal' | 'Overloaded';

export interface EmployeeWorkload {
  _id: string;
  name: string;
  role: string;
  skills: string[];
  skillLevel: string;
  weeklyCapacity: number;
  availability: number; // percentage (0 - 100)
  effectiveCapacity: number; // weeklyCapacity * (availability / 100)
  assignedWorkload: number; // sum of active (non-completed) task hours
  completedWorkload: number; // sum of completed task hours
  utilization: number; // (assignedWorkload / effectiveCapacity) * 100
  remainingCapacity: number; // effectiveCapacity - assignedWorkload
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
    deadline: Date | string | null;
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

export const calculateStatus = (utilization: number): WorkloadStatus => {
  if (utilization > 100) return 'Overloaded';
  if (utilization >= 80) return 'Optimal';
  return 'Available';
};

export const calculateEmployeeWorkload = async (
  employeeId: string
): Promise<EmployeeWorkload | null> => {
  const member = await teamService.getTeamMemberById(employeeId);
  if (!member) return null;

  const allTasks = await taskService.getAllTasks();

  const assignedTasks = allTasks.filter((t) => {
    const aId =
      typeof t.assignee === 'object' && t.assignee !== null
        ? t.assignee._id
        : t.assignee;
    return aId && aId.toString() === employeeId.toString();
  });

  const weeklyCap = Number(member.weeklyCapacity) || 40;
  const avail = member.availability !== undefined ? Number(member.availability) : 100;
  const effectiveCapacity = Math.round((weeklyCap * (avail / 100)) * 10) / 10;

  const activeTasks = assignedTasks.filter((t) => t.status !== 'Completed');
  const completedTasks = assignedTasks.filter((t) => t.status === 'Completed');

  const assignedWorkload = activeTasks.reduce(
    (sum, t) => sum + (Number(t.estimatedHours) || 0),
    0
  );
  const completedWorkload = completedTasks.reduce(
    (sum, t) => sum + (Number(t.estimatedHours) || 0),
    0
  );

  const utilization =
    effectiveCapacity > 0
      ? Math.round((assignedWorkload / effectiveCapacity) * 1000) / 10
      : 0;

  const remainingCapacity =
    Math.round((effectiveCapacity - assignedWorkload) * 10) / 10;

  const status = calculateStatus(utilization);

  return {
    _id: member._id.toString(),
    name: member.name,
    role: member.role,
    skills: member.skills || [],
    skillLevel: member.skillLevel || 'Mid',
    weeklyCapacity: weeklyCap,
    availability: avail,
    effectiveCapacity,
    assignedWorkload,
    completedWorkload,
    utilization,
    remainingCapacity,
    status,
    taskCount: assignedTasks.length,
    activeTaskCount: activeTasks.length,
    tasks: assignedTasks.map((t) => ({
      _id: t._id.toString(),
      title: t.title,
      project: t.project,
      estimatedHours: t.estimatedHours,
      priority: t.priority,
      status: t.status,
      deadline: t.deadline,
    })),
  };
};

export const calculateTeamWorkload = async (): Promise<TeamWorkloadSummary> => {
  const allMembers = await teamService.getAllTeamMembers();
  const allTasks = await taskService.getAllTasks();

  const membersWorkload: EmployeeWorkload[] = [];

  for (const member of allMembers) {
    const memberId = member._id.toString();
    const assignedTasks = allTasks.filter((t) => {
      const aId =
        typeof t.assignee === 'object' && t.assignee !== null
          ? t.assignee._id
          : t.assignee;
      return aId && aId.toString() === memberId;
    });

    const weeklyCap = Number(member.weeklyCapacity) || 40;
    const avail = member.availability !== undefined ? Number(member.availability) : 100;
    const effectiveCapacity = Math.round((weeklyCap * (avail / 100)) * 10) / 10;

    const activeTasks = assignedTasks.filter((t) => t.status !== 'Completed');
    const completedTasks = assignedTasks.filter((t) => t.status === 'Completed');

    const assignedWorkload = activeTasks.reduce(
      (sum, t) => sum + (Number(t.estimatedHours) || 0),
      0
    );
    const completedWorkload = completedTasks.reduce(
      (sum, t) => sum + (Number(t.estimatedHours) || 0),
      0
    );

    const utilization =
      effectiveCapacity > 0
        ? Math.round((assignedWorkload / effectiveCapacity) * 1000) / 10
        : 0;

    const remainingCapacity =
      Math.round((effectiveCapacity - assignedWorkload) * 10) / 10;

    const status = calculateStatus(utilization);

    membersWorkload.push({
      _id: memberId,
      name: member.name,
      role: member.role,
      skills: member.skills || [],
      skillLevel: member.skillLevel || 'Mid',
      weeklyCapacity: weeklyCap,
      availability: avail,
      effectiveCapacity,
      assignedWorkload,
      completedWorkload,
      utilization,
      remainingCapacity,
      status,
      taskCount: assignedTasks.length,
      activeTaskCount: activeTasks.length,
      tasks: assignedTasks.map((t) => ({
        _id: t._id.toString(),
        title: t.title,
        project: t.project,
        estimatedHours: t.estimatedHours,
        priority: t.priority,
        status: t.status,
        deadline: t.deadline,
      })),
    });
  }

  // Calculate unassigned tasks
  const unassignedTasks = allTasks.filter((t) => {
    const aId =
      typeof t.assignee === 'object' && t.assignee !== null
        ? t.assignee._id
        : t.assignee;
    return !aId;
  });

  const unassignedWorkload = unassignedTasks
    .filter((t) => t.status !== 'Completed')
    .reduce((sum, t) => sum + (Number(t.estimatedHours) || 0), 0);

  const totalCapacity = membersWorkload.reduce((sum, m) => sum + m.weeklyCapacity, 0);
  const totalEffectiveCapacity = Math.round(
    membersWorkload.reduce((sum, m) => sum + m.effectiveCapacity, 0) * 10
  ) / 10;
  const totalAssignedWorkload = membersWorkload.reduce((sum, m) => sum + m.assignedWorkload, 0);
  const totalCompletedWorkload = membersWorkload.reduce((sum, m) => sum + m.completedWorkload, 0);

  const overallUtilization =
    totalEffectiveCapacity > 0
      ? Math.round((totalAssignedWorkload / totalEffectiveCapacity) * 1000) / 10
      : 0;

  const overloadedCount = membersWorkload.filter((m) => m.status === 'Overloaded').length;
  const optimalCount = membersWorkload.filter((m) => m.status === 'Optimal').length;
  const availableCount = membersWorkload.filter((m) => m.status === 'Available').length;

  return {
    totalCapacity,
    totalEffectiveCapacity,
    totalAssignedWorkload,
    totalCompletedWorkload,
    overallUtilization,
    overloadedCount,
    optimalCount,
    availableCount,
    unassignedWorkload,
    unassignedTaskCount: unassignedTasks.length,
    members: membersWorkload,
  };
};
