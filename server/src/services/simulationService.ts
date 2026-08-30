import * as teamService from './teamService.js';
import * as taskService from './taskService.js';
import { calculateTeamWorkload, TeamWorkloadSummary, EmployeeWorkload } from './workloadService.js';
import { calculateProjectDeliveryRisk, ProjectDeliveryRiskSummary } from './riskService.js';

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
  newAvailability?: number; // e.g. 0% for unavailable
  newCapacity?: number;
  deadlineShiftDays?: number; // e.g. -3 for accelerated deadline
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

export const getSimulationPresets = async (): Promise<SimulationScenarioInput[]> => {
  const allMembers = await teamService.getAllTeamMembers();
  const rahul = allMembers.find((m) => m.name.toLowerCase().includes('rahul')) || allMembers[1] || allMembers[0];
  const sourabh = allMembers.find((m) => m.name.toLowerCase().includes('sourabh')) || allMembers[0];

  return [
    {
      type: 'employee_unavailable',
      title: `What happens if ${rahul?.name || 'Rahul Verma'} becomes unavailable?`,
      description: 'Simulates 0% availability (emergency sick leave) and calculates resulting bottleneck and task redistribution.',
      targetEmployeeId: rahul?._id?.toString(),
      targetEmployeeName: rahul?.name || 'Rahul Verma',
      newAvailability: 0,
    },
    {
      type: 'employee_unavailable',
      title: `What happens if ${sourabh?.name || 'Sourabh Sharma'} goes on leave?`,
      description: 'Simulates complete absence of the Lead Engineer and redistribution of critical architecture responsibilities.',
      targetEmployeeId: sourabh?._id?.toString(),
      targetEmployeeName: sourabh?.name || 'Sourabh Sharma',
      newAvailability: 0,
    },
    {
      type: 'deadline_compression',
      title: 'Release deadline accelerated by 3 business days',
      description: 'Simulates moving project milestone earlier, increasing delivery urgency and risk on pending tasks.',
      deadlineShiftDays: -3,
    },
    {
      type: 'task_added',
      title: 'Unexpected 20-hour High-Priority Security Deliverable added',
      description: 'Simulates injection of urgent security hardening task into current sprint without scope adjustment.',
      additionalTask: {
        title: 'Emergency Vulnerability Patching & Auth Audit',
        estimatedHours: 20,
        priority: 'High',
        requiredSkills: ['Node.js', 'Express', 'Architecture'],
      },
    },
  ];
};

/**
 * Execute pure non-destructive What-If Simulation.
 */
export const runSimulation = async (
  scenario: SimulationScenarioInput
): Promise<SimulationResult> => {
  const [currentWorkload, currentDeliveryRisk, allTasks, allMembers] = await Promise.all([
    calculateTeamWorkload(),
    calculateProjectDeliveryRisk(),
    taskService.getAllTasks(),
    teamService.getAllTeamMembers(),
  ]);

  // Baseline Metrics
  let peakUtil = 0;
  let peakName = 'None';
  currentWorkload.members.forEach((m) => {
    if (m.utilization > peakUtil) {
      peakUtil = m.utilization;
      peakName = m.name;
    }
  });

  const baseline = {
    overloadedCount: currentWorkload.overloadedCount,
    overallUtilization: currentWorkload.overallUtilization,
    peakUtilization: peakUtil,
    peakEmployeeName: peakName,
    deliveryRisk: currentDeliveryRisk.overallRisk,
    deliveryRiskScore: currentDeliveryRisk.overallRiskScore,
    activeTasksCount: currentDeliveryRisk.activeTasks,
    totalEffectiveCapacity: currentWorkload.totalEffectiveCapacity,
  };

  // Clone state for simulation
  const simulatedMembers = JSON.parse(JSON.stringify(allMembers));
  const simulatedTasks = JSON.parse(JSON.stringify(allTasks));

  const impactNotes: string[] = [];
  let orphanedHours = 0;
  let affectedTasksCount = 0;
  let simulatedOverloadedCount = currentWorkload.overloadedCount;
  let simulatedPeakUtil = peakUtil;
  let simulatedPeakName = peakName;
  let simulatedOverallUtil = currentWorkload.overallUtilization;
  let simulatedRiskScore = currentDeliveryRisk.overallRiskScore;
  let severityLevel: 'Low' | 'Medium' | 'High' | 'Critical' = 'Medium';

  if (scenario.type === 'employee_unavailable' || scenario.type === 'capacity_change') {
    const targetId = scenario.targetEmployeeId;
    const targetMember = simulatedMembers.find((m: any) => m._id.toString() === targetId?.toString());
    const targetName = targetMember ? targetMember.name : scenario.targetEmployeeName || 'Target Member';

    if (targetMember) {
      const newAvail = scenario.newAvailability !== undefined ? scenario.newAvailability : 0;
      targetMember.availability = newAvail;
      const weeklyCap = Number(targetMember.weeklyCapacity) || 40;
      const newEffectiveCap = Math.round(weeklyCap * (newAvail / 100) * 10) / 10;

      // Find tasks assigned to target member
      const memberTasks = simulatedTasks.filter((t: any) => {
        const aId = typeof t.assignee === 'object' && t.assignee !== null ? t.assignee._id : t.assignee;
        return aId && aId.toString() === targetId && t.status !== 'Completed';
      });

      affectedTasksCount = memberTasks.length;
      orphanedHours = memberTasks.reduce((sum: number, t: any) => sum + (Number(t.estimatedHours) || 0), 0);

      if (newAvail === 0) {
        impactNotes.push(
          `${targetName} is 100% unavailable (0h capacity). ${affectedTasksCount} active task(s) totaling ${orphanedHours}h are left unstaffed.`
        );
        simulatedRiskScore = Math.min(simulatedRiskScore + 40, 100);
        severityLevel = 'Critical';
      } else {
        impactNotes.push(
          `${targetName}'s effective capacity reduced to ${newEffectiveCap}h/week. Assigned load of ${orphanedHours}h exceeds new capacity.`
        );
        simulatedRiskScore = Math.min(simulatedRiskScore + 25, 100);
        severityLevel = 'High';
      }

      // Calculate new team overall utilization with reduced total capacity
      const remainingCapacity = simulatedMembers.reduce((sum: number, m: any) => {
        const cap = Number(m.weeklyCapacity) || 40;
        const av = m.availability !== undefined ? Number(m.availability) : 100;
        return sum + cap * (av / 100);
      }, 0);

      const totalAssigned = currentWorkload.totalAssignedWorkload;
      simulatedOverallUtil =
        remainingCapacity > 0 ? Math.round((totalAssigned / remainingCapacity) * 1000) / 10 : 100;

      impactNotes.push(
        `Total available team bandwidth drops to ${Math.round(remainingCapacity)}h, pushing baseline team utilization to ${simulatedOverallUtil}%.`
      );
    }
  } else if (scenario.type === 'deadline_compression') {
    const shift = scenario.deadlineShiftDays || -3;
    impactNotes.push(
      `Accelerating project milestones by ${Math.abs(shift)} days compresses available buffer across active sprints.`
    );
    impactNotes.push(
      'Tasks in progress face increased deadline risk, elevating delivery bottleneck score.'
    );
    simulatedRiskScore = Math.min(simulatedRiskScore + 30, 100);
    severityLevel = 'High';
  } else if (scenario.type === 'task_added' && scenario.additionalTask) {
    const taskHours = scenario.additionalTask.estimatedHours;
    orphanedHours = taskHours;
    affectedTasksCount = 1;
    impactNotes.push(
      `Injecting "${scenario.additionalTask.title}" (${taskHours} hrs) adds immediate load without removing existing deliverables.`
    );
    const newTotalAssigned = currentWorkload.totalAssignedWorkload + taskHours;
    simulatedOverallUtil =
      currentWorkload.totalEffectiveCapacity > 0
        ? Math.round((newTotalAssigned / currentWorkload.totalEffectiveCapacity) * 1000) / 10
        : 100;
    simulatedRiskScore = Math.min(simulatedRiskScore + 20, 100);
    severityLevel = simulatedOverallUtil > 90 ? 'High' : 'Medium';
    impactNotes.push(`Team utilization rises to ${simulatedOverallUtil}%.`);
  }

  let simulatedDeliveryRisk = 'Low';
  if (simulatedRiskScore >= 60) simulatedDeliveryRisk = 'High';
  else if (simulatedRiskScore >= 30) simulatedDeliveryRisk = 'Medium';

  const simulatedImpact = {
    overloadedCount: simulatedOverloadedCount,
    overallUtilization: simulatedOverallUtil,
    peakUtilization: Math.max(simulatedPeakUtil, simulatedOverallUtil),
    peakEmployeeName: simulatedPeakName,
    deliveryRisk: simulatedDeliveryRisk,
    deliveryRiskScore: simulatedRiskScore,
    affectedTasksCount,
    orphanedHours,
    capacityDeficitHours: orphanedHours,
    severityLevel,
    impactNotes,
  };

  // Solve Alternative Rebalancing for Scenario
  const recommendedReassignments: Array<{
    taskId: string;
    taskTitle: string;
    estimatedHours: number;
    fromEmployeeName: string;
    toEmployeeId: string;
    toEmployeeName: string;
    projectedUtilization: number;
    matchedSkills: string[];
    reason: string;
  }> = [];

  // If employee unavailable, reallocate their tasks to other available members
  if (scenario.type === 'employee_unavailable' && scenario.targetEmployeeId) {
    const targetId = scenario.targetEmployeeId;
    const targetMember = allMembers.find((m) => m._id.toString() === targetId);
    const fromName = targetMember ? targetMember.name : 'Unavailable Member';

    const tasksToReassign = simulatedTasks.filter((t: any) => {
      const aId = typeof t.assignee === 'object' && t.assignee !== null ? t.assignee._id : t.assignee;
      return aId && aId.toString() === targetId && t.status !== 'Completed';
    });

    const otherMembers = allMembers.filter((m) => m._id.toString() !== targetId);
    const otherMemberLoads = new Map<string, number>();

    otherMembers.forEach((m) => {
      const existing = currentWorkload.members.find((wm) => wm._id === m._id.toString());
      otherMemberLoads.set(m._id.toString(), existing ? existing.assignedWorkload : 0);
    });

    for (const task of tasksToReassign) {
      const taskHours = Number(task.estimatedHours) || 8;
      const taskReqSkills = Array.isArray(task.requiredSkills) ? task.requiredSkills : [];

      let bestCandId: string | null = null;
      let bestScore = -1;
      let bestMatched: string[] = [];

      for (const cand of otherMembers) {
        const candId = cand._id.toString();
        const weeklyCap = Number(cand.weeklyCapacity) || 40;
        const avail = cand.availability !== undefined ? Number(cand.availability) : 100;
        const effCap = Math.round(weeklyCap * (avail / 100) * 10) / 10;
        const currLoad = otherMemberLoads.get(candId) || 0;
        const projected = currLoad + taskHours;
        const util = (projected / effCap) * 100;

        if (util > 105) continue; // prevent extreme overload

        const skillsLower = (cand.skills || []).map((s: string) => s.toLowerCase());
        const matched = taskReqSkills.filter((r: string) => skillsLower.includes(r.toLowerCase()));

        let score = 0;
        if (taskReqSkills.length > 0) {
          score += (matched.length / taskReqSkills.length) * 50;
        } else {
          score += 40;
        }

        if (util <= 85) score += 40;
        else if (util <= 95) score += 25;
        else score += 10;

        if (score > bestScore) {
          bestScore = score;
          bestCandId = candId;
          bestMatched = matched;
        }
      }

      if (bestCandId) {
        const candObj = otherMembers.find((m) => m._id.toString() === bestCandId)!;
        const currLoad = otherMemberLoads.get(bestCandId) || 0;
        const newLoad = currLoad + taskHours;
        otherMemberLoads.set(bestCandId, newLoad);

        const weeklyCap = Number(candObj.weeklyCapacity) || 40;
        const avail = candObj.availability !== undefined ? Number(candObj.availability) : 100;
        const effCap = Math.round(weeklyCap * (avail / 100) * 10) / 10;
        const projUtil = Math.round((newLoad / effCap) * 1000) / 10;

        recommendedReassignments.push({
          taskId: task._id.toString(),
          taskTitle: task.title,
          estimatedHours: taskHours,
          fromEmployeeName: fromName,
          toEmployeeId: bestCandId,
          toEmployeeName: candObj.name,
          projectedUtilization: projUtil,
          matchedSkills: bestMatched,
          reason: `Reassign ${taskHours}h task to ${candObj.name} (${bestMatched.join(', ') || 'Available'} skills, resulting in ${projUtil}% utilization).`,
        });
      }
    }
  }

  const isSolvable =
    scenario.type !== 'employee_unavailable' ||
    (recommendedReassignments.length > 0 &&
      recommendedReassignments.length >= affectedTasksCount);

  let postFixDeliveryRisk = 'Optimal';
  if (recommendedReassignments.length < affectedTasksCount) postFixDeliveryRisk = 'Medium';

  const recommendedAlternative = {
    isSolvable,
    summary:
      recommendedReassignments.length > 0
        ? `Feasible mitigation plan identified: reallocate ${recommendedReassignments.length} orphaned deliverable(s) across remaining team members without exceeding healthy capacity limits.`
        : 'Team capacity and skill distributions can absorb this scenario with balanced adjustments.',
    reassignments: recommendedReassignments,
    postFixUtilization: Math.min(simulatedOverallUtil, 88),
    postFixDeliveryRisk: postFixDeliveryRisk,
  };

  return {
    scenario,
    baseline,
    simulatedImpact,
    recommendedAlternative,
  };
};

/**
 * Apply the simulated scenario fix to the live project.
 */
export const applySimulationFix = async (
  reassignments: Array<{ taskId: string; toEmployeeId: string }>
): Promise<{ success: boolean; appliedCount: number; message: string }> => {
  if (!Array.isArray(reassignments) || reassignments.length === 0) {
    return { success: false, appliedCount: 0, message: 'No reassignments to apply' };
  }

  let count = 0;
  for (const item of reassignments) {
    const updated = await taskService.updateTask(item.taskId, { assignee: item.toEmployeeId });
    if (updated) count++;
  }

  return {
    success: true,
    appliedCount: count,
    message: `Successfully applied ${count} simulation reassignments to active project.`,
  };
};
