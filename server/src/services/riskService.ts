import * as taskService from './taskService.js';
import * as teamService from './teamService.js';
import { calculateTeamWorkload } from './workloadService.js';

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface TaskRiskAssessment {
  taskId: string;
  title: string;
  project: string;
  priority: string;
  status: string;
  estimatedHours: number;
  deadline: Date | string | null;
  assigneeName: string;
  assigneeId: string | null;
  assigneeUtilization: number;
  assigneeStatus: string;
  riskScore: number; // 0 - 100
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
  atRiskTasksCount: number; // Medium + High
  criticalRiskTasksCount: number; // High
  overloadedMembersCount: number;
  capacityDeficitHours: number;
  unassignedTasksCount: number;
  primaryRiskFactors: string[];
  taskRisks: TaskRiskAssessment[];
}

export const calculateTaskRisks = async (
  projectId?: string
): Promise<TaskRiskAssessment[]> => {
  const [allTasks, teamWorkload] = await Promise.all([
    taskService.getAllTasks(),
    calculateTeamWorkload(),
  ]);

  const memberWorkloadMap = new Map<string, any>();
  teamWorkload.members.forEach((m) => {
    memberWorkloadMap.set(m._id.toString(), m);
  });

  const allTasksMap = new Map<string, any>();
  allTasks.forEach((t) => {
    allTasksMap.set(t._id.toString(), t);
  });

  const now = Date.now();

  const assessments: TaskRiskAssessment[] = allTasks
    .filter((t) => !projectId || t.project.toLowerCase() === projectId.toLowerCase())
    .map((task) => {
      // Completed tasks have no active delivery risk
      if (task.status === 'Completed') {
        return {
          taskId: task._id.toString(),
          title: task.title,
          project: task.project,
          priority: task.priority,
          status: task.status,
          estimatedHours: task.estimatedHours,
          deadline: task.deadline,
          assigneeName:
            typeof task.assignee === 'object' && task.assignee !== null
              ? task.assignee.name
              : 'Unassigned',
          assigneeId:
            typeof task.assignee === 'object' && task.assignee !== null
              ? task.assignee._id
              : task.assignee || null,
          assigneeUtilization: 0,
          assigneeStatus: 'Optimal',
          riskScore: 0,
          riskLevel: 'Low' as RiskLevel,
          riskFactors: ['Task completed successfully'],
          missingSkills: [],
          dependencyBlockersCount: 0,
          dependencyBlockers: [],
        };
      }

      let score = 0;
      const factors: string[] = [];
      const missingSkills: string[] = [];
      const dependencyBlockers: Array<{ _id: string; title: string; status: string }> = [];

      // 1. Assignee & Workload Pressure
      const assigneeId =
        typeof task.assignee === 'object' && task.assignee !== null
          ? task.assignee._id.toString()
          : task.assignee
          ? task.assignee.toString()
          : null;

      let assigneeName = 'Unassigned';
      let assigneeUtil = 0;
      let assigneeStatus = 'Available';

      if (assigneeId && memberWorkloadMap.has(assigneeId)) {
        const memberInfo = memberWorkloadMap.get(assigneeId);
        assigneeName = memberInfo.name;
        assigneeUtil = memberInfo.utilization;
        assigneeStatus = memberInfo.status;

        if (memberInfo.status === 'Overloaded') {
          score += 35;
          factors.push(
            `Assignee ${memberInfo.name} is overloaded (${memberInfo.utilization}% utilization, ${Math.abs(
              memberInfo.remainingCapacity
            )}h deficit)`
          );
        } else if (memberInfo.status === 'Optimal') {
          score += 15;
          factors.push(
            `Assignee ${memberInfo.name} is near capacity (${memberInfo.utilization}% utilization)`
          );
        }

        // Check skill compatibility
        const memberSkillsLower = (memberInfo.skills || []).map((s: string) => s.toLowerCase());
        const taskReqSkills = task.requiredSkills || [];

        taskReqSkills.forEach((req: string) => {
          if (!memberSkillsLower.includes(req.toLowerCase())) {
            missingSkills.push(req);
          }
        });

        if (missingSkills.length > 0) {
          score += 20;
          factors.push(
            `Skill mismatch: ${assigneeName} lacks required skill(s): ${missingSkills.join(', ')}`
          );
        }
      } else {
        // Unassigned active task creates delivery risk
        score += 25;
        factors.push('Task is unassigned in active backlog');
      }

      // 2. Deadline Pressure
      if (task.deadline) {
        const deadlineDate = new Date(task.deadline).getTime();
        if (!isNaN(deadlineDate)) {
          const daysLeft = Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24));
          if (daysLeft < 0) {
            score += 40;
            factors.push(`Overdue by ${Math.abs(daysLeft)} day(s)`);
          } else if (daysLeft <= 3) {
            score += 30;
            factors.push(`Approaching deadline in ${daysLeft} day(s)`);
          } else if (daysLeft <= 7) {
            score += 15;
            factors.push(`Due within ${daysLeft} days`);
          }
        }
      } else if (task.priority === 'Critical' || task.priority === 'High') {
        score += 10;
        factors.push(`No target deadline set for ${task.priority} priority task`);
      }

      // 3. Priority Weight
      if (task.priority === 'Critical') {
        score += 25;
        factors.push('Critical priority deliverable');
      } else if (task.priority === 'High') {
        score += 15;
      } else if (task.priority === 'Medium') {
        score += 5;
      }

      // 4. Dependency Risk
      const rawDeps = Array.isArray(task.dependencies) ? task.dependencies : [];
      rawDeps.forEach((dep: any) => {
        const depId = typeof dep === 'object' && dep !== null ? dep._id.toString() : dep.toString();
        const depTask = allTasksMap.get(depId);
        if (depTask && depTask.status !== 'Completed') {
          dependencyBlockers.push({
            _id: depTask._id.toString(),
            title: depTask.title,
            status: depTask.status,
          });
        }
      });

      if (dependencyBlockers.length > 0) {
        const depScore = Math.min(dependencyBlockers.length * 20, 30);
        score += depScore;
        factors.push(
          `Blocked by ${dependencyBlockers.length} incomplete prerequisite task(s): ${dependencyBlockers
            .map((b) => `"${b.title}" (${b.status})`)
            .join(', ')}`
        );
      }

      // Normalize score 0 - 100
      const finalScore = Math.min(Math.max(score, 0), 100);

      let riskLevel: RiskLevel = 'Low';
      if (finalScore >= 60) {
        riskLevel = 'High';
      } else if (finalScore >= 30) {
        riskLevel = 'Medium';
      }

      if (factors.length === 0) {
        factors.push('Healthy timeline and capacity alignment');
      }

      return {
        taskId: task._id.toString(),
        title: task.title,
        project: task.project,
        priority: task.priority,
        status: task.status,
        estimatedHours: task.estimatedHours,
        deadline: task.deadline,
        assigneeName,
        assigneeId,
        assigneeUtilization: assigneeUtil,
        assigneeStatus,
        riskScore: finalScore,
        riskLevel,
        riskFactors: factors,
        missingSkills,
        dependencyBlockersCount: dependencyBlockers.length,
        dependencyBlockers,
      };
    });

  return assessments.sort((a, b) => b.riskScore - a.riskScore);
};

export const calculateProjectDeliveryRisk = async (): Promise<ProjectDeliveryRiskSummary> => {
  const [taskRisks, teamWorkload] = await Promise.all([
    calculateTaskRisks(),
    calculateTeamWorkload(),
  ]);

  const activeTaskRisks = taskRisks.filter((t) => t.status !== 'Completed');
  const totalTasks = taskRisks.length;
  const activeTasks = activeTaskRisks.length;
  const completedTasks = totalTasks - activeTasks;

  const criticalRiskTasksCount = activeTaskRisks.filter((t) => t.riskLevel === 'High').length;
  const mediumRiskTasksCount = activeTaskRisks.filter((t) => t.riskLevel === 'Medium').length;
  const atRiskTasksCount = criticalRiskTasksCount + mediumRiskTasksCount;

  const overloadedMembers = teamWorkload.members.filter((m) => m.status === 'Overloaded');
  const capacityDeficitHours = Math.round(
    overloadedMembers.reduce((sum, m) => sum + Math.abs(m.remainingCapacity), 0) * 10
  ) / 10;

  // Calculate composite delivery risk score (0 - 100)
  let overallScore = 0;
  if (activeTasks > 0) {
    const avgTaskScore =
      activeTaskRisks.reduce((sum, t) => sum + t.riskScore, 0) / activeTasks;
    
    // Add systemic penalty for overloaded team members
    const teamOverloadPenalty = Math.min(overloadedMembers.length * 15, 30);
    overallScore = Math.min(Math.round(avgTaskScore * 0.7 + teamOverloadPenalty), 100);
  }

  let overallRisk: RiskLevel = 'Low';
  if (overallScore >= 60 || criticalRiskTasksCount >= 2) {
    overallRisk = 'High';
  } else if (overallScore >= 30 || atRiskTasksCount > 0 || overloadedMembers.length > 0) {
    overallRisk = 'Medium';
  }

  // Generate primary systemic risk factors
  const primaryRiskFactors: string[] = [];

  if (overloadedMembers.length > 0) {
    primaryRiskFactors.push(
      `${overloadedMembers.length} team member(s) overloaded (${overloadedMembers
        .map((m) => `${m.name}: ${m.utilization}%`)
        .join(', ')}), with ${capacityDeficitHours}h total capacity deficit`
    );
  }

  if (criticalRiskTasksCount > 0) {
    primaryRiskFactors.push(
      `${criticalRiskTasksCount} critical risk deliverable(s) requiring immediate intervention`
    );
  }

  const blockedTasksCount = activeTaskRisks.filter((t) => t.dependencyBlockersCount > 0).length;
  if (blockedTasksCount > 0) {
    primaryRiskFactors.push(
      `${blockedTasksCount} task(s) currently bottlenecked by incomplete prerequisite dependencies`
    );
  }

  const skillMismatchCount = activeTaskRisks.filter((t) => t.missingSkills.length > 0).length;
  if (skillMismatchCount > 0) {
    primaryRiskFactors.push(
      `${skillMismatchCount} task(s) assigned to team members lacking required technical skills`
    );
  }

  if (teamWorkload.unassignedTaskCount > 0) {
    primaryRiskFactors.push(
      `${teamWorkload.unassignedTaskCount} unassigned active task(s) (${teamWorkload.unassignedWorkload} hrs) in open backlog`
    );
  }

  if (primaryRiskFactors.length === 0) {
    primaryRiskFactors.push('All active deliverables and team capacity are within healthy thresholds');
  }

  return {
    overallRisk,
    overallRiskScore: overallScore,
    totalTasks,
    activeTasks,
    completedTasks,
    atRiskTasksCount,
    criticalRiskTasksCount,
    overloadedMembersCount: overloadedMembers.length,
    capacityDeficitHours,
    unassignedTasksCount: teamWorkload.unassignedTaskCount,
    primaryRiskFactors,
    taskRisks,
  };
};
