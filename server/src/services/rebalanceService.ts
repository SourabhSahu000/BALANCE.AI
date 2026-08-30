import * as teamService from './teamService.js';
import * as taskService from './taskService.js';
import { calculateTeamWorkload, TeamWorkloadSummary, EmployeeWorkload } from './workloadService.js';
import { calculateProjectDeliveryRisk, ProjectDeliveryRiskSummary } from './riskService.js';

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
  suitabilityScore: number; // 0 - 100
  isFeasible: boolean;
  notes: string;
}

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

/**
 * Find candidate team members to take over a specific task or help an overloaded employee.
 */
export const findReassignmentCandidates = async (
  taskId?: string,
  overloadedEmployeeId?: string
): Promise<ReassignmentCandidate[]> => {
  const [allMembers, allTasks, teamWorkload] = await Promise.all([
    teamService.getAllTeamMembers(),
    taskService.getAllTasks(),
    calculateTeamWorkload(),
  ]);

  let targetTask: any = null;
  if (taskId) {
    targetTask = allTasks.find((t) => t._id.toString() === taskId.toString());
  }

  const memberWorkloadMap = new Map<string, EmployeeWorkload>();
  teamWorkload.members.forEach((m) => memberWorkloadMap.set(m._id.toString(), m));

  const candidates: ReassignmentCandidate[] = [];

  for (const member of allMembers) {
    const memberId = member._id.toString();

    // Skip current assignee or designated overloaded employee if looking to offload
    if (overloadedEmployeeId && memberId === overloadedEmployeeId.toString()) {
      continue;
    }
    if (targetTask) {
      const currentAssigneeId =
        typeof targetTask.assignee === 'object' && targetTask.assignee !== null
          ? targetTask.assignee._id?.toString()
          : targetTask.assignee?.toString();
      if (currentAssigneeId && currentAssigneeId === memberId) {
        continue;
      }
    }

    const wl = memberWorkloadMap.get(memberId);
    const weeklyCap = Number(member.weeklyCapacity) || 40;
    const avail = member.availability !== undefined ? Number(member.availability) : 100;
    const effectiveCapacity = Math.round(weeklyCap * (avail / 100) * 10) / 10;
    const currentWorkload = wl ? wl.assignedWorkload : 0;
    const currentUtilization = wl ? wl.utilization : 0;
    const remainingCapacity = Math.round((effectiveCapacity - currentWorkload) * 10) / 10;

    const taskHours = targetTask ? Number(targetTask.estimatedHours) || 8 : 8;
    const taskReqSkills = targetTask && Array.isArray(targetTask.requiredSkills) ? targetTask.requiredSkills : [];

    const memberSkills = (member.skills || []).map((s: string) => s.trim());
    const memberSkillsLower = memberSkills.map((s: string) => s.toLowerCase());

    const matchedSkills: string[] = [];
    const missingSkills: string[] = [];

    taskReqSkills.forEach((req: string) => {
      if (memberSkillsLower.includes(req.toLowerCase())) {
        matchedSkills.push(req);
      } else {
        missingSkills.push(req);
      }
    });

    const projectedWorkload = currentWorkload + taskHours;
    const projectedUtilization =
      effectiveCapacity > 0
        ? Math.round((projectedWorkload / effectiveCapacity) * 1000) / 10
        : 999;
    const projectedRemainingCapacity = Math.round((effectiveCapacity - projectedWorkload) * 10) / 10;

    // Feasibility: must not overload candidate beyond 100% capacity
    const isFeasible = projectedUtilization <= 100 && (taskReqSkills.length === 0 || matchedSkills.length > 0);

    // Scoring (0 - 100)
    let score = 0;

    // 1. Skill Match Score (up to 40 pts)
    if (taskReqSkills.length === 0) {
      score += 35;
    } else {
      const matchRatio = matchedSkills.length / taskReqSkills.length;
      score += Math.round(matchRatio * 40);
    }

    // 2. Capacity & Utilization Headroom (up to 40 pts)
    if (projectedUtilization <= 75) {
      score += 40;
    } else if (projectedUtilization <= 85) {
      score += 35;
    } else if (projectedUtilization <= 95) {
      score += 20;
    } else if (projectedUtilization <= 100) {
      score += 10;
    } else {
      score -= 30; // penalty for exceeding capacity
    }

    // 3. Seniority / Skill Level (up to 20 pts)
    if (targetTask && (targetTask.priority === 'Critical' || targetTask.priority === 'High')) {
      if (member.skillLevel === 'Lead' || member.skillLevel === 'Senior') {
        score += 20;
      } else if (member.skillLevel === 'Mid') {
        score += 10;
      }
    } else {
      score += 15;
    }

    const suitabilityScore = Math.min(Math.max(score, 0), 100);

    let notes = '';
    if (!isFeasible) {
      if (projectedUtilization > 100) {
        notes = `Would exceed capacity (${projectedUtilization}% utilization, ${Math.abs(projectedRemainingCapacity)}h deficit)`;
      } else {
        notes = `Missing all required skills (${missingSkills.join(', ')})`;
      }
    } else if (missingSkills.length === 0) {
      notes = `Perfect skill match (${matchedSkills.join(', ')}). Retains ${projectedRemainingCapacity}h available headroom.`;
    } else {
      notes = `Partial skill match (${matchedSkills.join(', ')}). Retains ${projectedRemainingCapacity}h available headroom.`;
    }

    candidates.push({
      employeeId: memberId,
      employeeName: member.name,
      role: member.role,
      skillLevel: member.skillLevel || 'Mid',
      currentUtilization,
      currentWorkload,
      effectiveCapacity,
      remainingCapacity,
      projectedUtilization,
      projectedRemainingCapacity,
      matchedSkills,
      missingSkills,
      suitabilityScore,
      isFeasible,
      notes,
    });
  }

  return candidates.sort((a, b) => b.suitabilityScore - a.suitabilityScore);
};

/**
 * Generate a deterministic Workload Optimization and Rebalance Plan.
 */
export const optimizeWorkload = async (options?: {
  protectCriticalTasks?: boolean;
  maxReassignments?: number;
}): Promise<RebalancePlan> => {
  const [currentWorkload, currentDeliveryRisk, allTasks, allMembers] = await Promise.all([
    calculateTeamWorkload(),
    calculateProjectDeliveryRisk(),
    taskService.getAllTasks(),
    teamService.getAllTeamMembers(),
  ]);

  const overloadedMembers = currentWorkload.members.filter((m) => m.status === 'Overloaded');

  const beforeMembers: EmployeeWorkload[] = JSON.parse(JSON.stringify(currentWorkload.members));

  // Find peak member currently
  let currentPeakUtilization = 0;
  let currentPeakName = 'None';
  currentWorkload.members.forEach((m) => {
    if (m.utilization > currentPeakUtilization) {
      currentPeakUtilization = m.utilization;
      currentPeakName = m.name;
    }
  });

  const currentSummary = {
    overloadedCount: overloadedMembers.length,
    overallUtilization: currentWorkload.overallUtilization,
    peakUtilization: currentPeakUtilization,
    peakEmployeeName: currentPeakName,
    deliveryRisk: currentDeliveryRisk.overallRisk,
    deliveryRiskScore: currentDeliveryRisk.overallRiskScore,
    atRiskTasksCount: currentDeliveryRisk.atRiskTasksCount,
  };

  // If no members are overloaded and no delivery risk spikes, report balanced
  if (overloadedMembers.length === 0) {
    return {
      isFeasible: true,
      statusMessage: 'Team workload is already balanced. All members operate within capacity thresholds.',
      currentSummary,
      proposedSummary: { ...currentSummary },
      expectedImpact: {
        utilizationReductionPct: 0,
        overloadedResolvedCount: 0,
        riskScoreReduction: 0,
        hoursReallocated: 0,
        summary: 'No workload rebalancing required. Team allocations are optimal.',
      },
      reassignments: [],
      beforeMembers,
      proposedMembers: beforeMembers,
    };
  }

  // Work with a simulated mutable state
  const simulatedTasks = JSON.parse(JSON.stringify(allTasks));
  const memberWorkloadState = new Map<
    string,
    {
      _id: string;
      name: string;
      role: string;
      skills: string[];
      skillLevel: string;
      weeklyCapacity: number;
      availability: number;
      effectiveCapacity: number;
      assignedHours: number;
      completedHours: number;
      tasks: any[];
    }
  >();

  allMembers.forEach((m) => {
    const weeklyCap = Number(m.weeklyCapacity) || 40;
    const avail = m.availability !== undefined ? Number(m.availability) : 100;
    const effectiveCapacity = Math.round(weeklyCap * (avail / 100) * 10) / 10;
    const mId = m._id.toString();
    const existing = currentWorkload.members.find((wm) => wm._id === mId);

    memberWorkloadState.set(mId, {
      _id: mId,
      name: m.name,
      role: m.role,
      skills: m.skills || [],
      skillLevel: m.skillLevel || 'Mid',
      weeklyCapacity: weeklyCap,
      availability: avail,
      effectiveCapacity,
      assignedHours: existing ? existing.assignedWorkload : 0,
      completedHours: existing ? existing.completedWorkload : 0,
      tasks: existing ? [...existing.tasks] : [],
    });
  });

  const reassignments: RebalanceAction[] = [];
  const maxActions = options?.maxReassignments || 5;

  // Process each overloaded member
  for (const overloaded of overloadedMembers) {
    if (reassignments.length >= maxActions) break;

    const overloadedState = memberWorkloadState.get(overloaded._id);
    if (!overloadedState) continue;

    // Get active tasks assigned to this overloaded member
    const activeMemberTasks = simulatedTasks.filter((t: any) => {
      const aId = typeof t.assignee === 'object' && t.assignee !== null ? t.assignee._id : t.assignee;
      return aId && aId.toString() === overloaded._id && t.status !== 'Completed';
    });

    // Sort movable candidate tasks:
    // Prefer moving High/Medium tasks that are NOT Critical (unless allowed), with size matching the deficit
    activeMemberTasks.sort((a: any, b: any) => {
      // Prioritize non-critical tasks for moving
      const pOrder: Record<string, number> = { Low: 1, Medium: 2, High: 3, Critical: 4 };
      const pDiff = (pOrder[a.priority] || 2) - (pOrder[b.priority] || 2);
      if (pDiff !== 0) return pDiff; // lower priority first
      return b.estimatedHours - a.estimatedHours;
    });

    for (const task of activeMemberTasks) {
      if (overloadedState.assignedHours <= overloadedState.effectiveCapacity) {
        break; // Overload resolved for this member
      }
      if (reassignments.length >= maxActions) break;

      const taskHours = Number(task.estimatedHours) || 8;
      const taskReqSkills = Array.isArray(task.requiredSkills) ? task.requiredSkills : [];

      // Find the best candidate among other members
      let bestCandidateId: string | null = null;
      let bestScore = -1;
      let bestMatchedSkills: string[] = [];

      for (const [candId, candState] of memberWorkloadState.entries()) {
        if (candId === overloaded._id) continue;

        const candRemaining = candState.effectiveCapacity - candState.assignedHours;
        const projectedHours = candState.assignedHours + taskHours;
        const projectedUtil = (projectedHours / candState.effectiveCapacity) * 100;

        // Skip if would overload the candidate
        if (projectedUtil > 100) continue;

        const candSkillsLower = (candState.skills || []).map((s: string) => s.toLowerCase());
        const matched = taskReqSkills.filter((req: string) => candSkillsLower.includes(req.toLowerCase()));

        // Skip if task requires skills and candidate has none
        if (taskReqSkills.length > 0 && matched.length === 0) continue;

        // Score this candidate
        let score = 0;
        if (taskReqSkills.length > 0) {
          score += (matched.length / taskReqSkills.length) * 50;
        } else {
          score += 40;
        }

        if (projectedUtil <= 85) score += 40;
        else if (projectedUtil <= 95) score += 25;
        else score += 10;

        if (score > bestScore) {
          bestScore = score;
          bestCandidateId = candId;
          bestMatchedSkills = matched;
        }
      }

      if (bestCandidateId) {
        const toState = memberWorkloadState.get(bestCandidateId)!;

        const fromUtilBefore = Math.round((overloadedState.assignedHours / overloadedState.effectiveCapacity) * 1000) / 10;
        const toUtilBefore = Math.round((toState.assignedHours / toState.effectiveCapacity) * 1000) / 10;

        // Apply shift in simulated state
        overloadedState.assignedHours -= taskHours;
        toState.assignedHours += taskHours;

        const fromUtilAfter = Math.round((overloadedState.assignedHours / overloadedState.effectiveCapacity) * 1000) / 10;
        const toUtilAfter = Math.round((toState.assignedHours / toState.effectiveCapacity) * 1000) / 10;

        // Update task assignee in simulated task list
        task.assignee = bestCandidateId;

        reassignments.push({
          taskId: task._id.toString(),
          taskTitle: task.title,
          taskPriority: task.priority,
          estimatedHours: taskHours,
          requiredSkills: taskReqSkills,
          fromEmployeeId: overloaded._id,
          fromEmployeeName: overloadedState.name,
          fromUtilizationBefore: fromUtilBefore,
          fromUtilizationAfter: fromUtilAfter,
          toEmployeeId: bestCandidateId,
          toEmployeeName: toState.name,
          toUtilizationBefore: toUtilBefore,
          toUtilizationAfter: toUtilAfter,
          matchedSkills: bestMatchedSkills,
          reason: `Reassign ${taskHours}h task "${task.title}" to ${toState.name} (${bestMatchedSkills.join(', ') || 'General'} matched skills, brings ${overloadedState.name} from ${fromUtilBefore}% to ${fromUtilAfter}%).`,
        });
      }
    }
  }

  // Calculate Proposed Members Workload State
  const proposedMembers: EmployeeWorkload[] = [];
  let proposedTotalCapacity = 0;
  let proposedTotalEffectiveCapacity = 0;
  let proposedTotalAssigned = 0;
  let proposedTotalCompleted = 0;
  let proposedOverloadedCount = 0;
  let proposedOptimalCount = 0;
  let proposedAvailableCount = 0;
  let proposedPeakUtil = 0;
  let proposedPeakName = 'None';

  for (const [mId, mState] of memberWorkloadState.entries()) {
    const util =
      mState.effectiveCapacity > 0
        ? Math.round((mState.assignedHours / mState.effectiveCapacity) * 1000) / 10
        : 0;
    const remaining = Math.round((mState.effectiveCapacity - mState.assignedHours) * 10) / 10;
    let status: 'Available' | 'Optimal' | 'Overloaded' = 'Available';
    if (util > 100) status = 'Overloaded';
    else if (util >= 80) status = 'Optimal';

    if (status === 'Overloaded') proposedOverloadedCount++;
    else if (status === 'Optimal') proposedOptimalCount++;
    else proposedAvailableCount++;

    if (util > proposedPeakUtil) {
      proposedPeakUtil = util;
      proposedPeakName = mState.name;
    }

    proposedTotalCapacity += mState.weeklyCapacity;
    proposedTotalEffectiveCapacity += mState.effectiveCapacity;
    proposedTotalAssigned += mState.assignedHours;
    proposedTotalCompleted += mState.completedHours;

    proposedMembers.push({
      _id: mId,
      name: mState.name,
      role: mState.role,
      skills: mState.skills,
      skillLevel: mState.skillLevel,
      weeklyCapacity: mState.weeklyCapacity,
      availability: mState.availability,
      effectiveCapacity: mState.effectiveCapacity,
      assignedWorkload: mState.assignedHours,
      completedWorkload: mState.completedHours,
      utilization: util,
      remainingCapacity: remaining,
      status,
      taskCount: mState.tasks.length,
      activeTaskCount: mState.tasks.length,
      tasks: mState.tasks,
    });
  }

  const proposedOverallUtil =
    proposedTotalEffectiveCapacity > 0
      ? Math.round((proposedTotalAssigned / proposedTotalEffectiveCapacity) * 1000) / 10
      : 0;

  // Calculate proposed risk impact
  const totalHoursReallocated = reassignments.reduce((sum, r) => sum + r.estimatedHours, 0);
  const overloadedResolvedCount = overloadedMembers.length - proposedOverloadedCount;
  const utilReduction = Math.max(Math.round((currentPeakUtilization - proposedPeakUtil) * 10) / 10, 0);
  const proposedDeliveryRiskScore = Math.max(
    currentDeliveryRisk.overallRiskScore - (overloadedResolvedCount * 30 + reassignments.length * 10),
    15
  );
  let proposedDeliveryRisk = 'Low';
  if (proposedDeliveryRiskScore >= 60 || proposedOverloadedCount > 0) proposedDeliveryRisk = 'High';
  else if (proposedDeliveryRiskScore >= 30) proposedDeliveryRisk = 'Medium';

  const proposedSummary = {
    overloadedCount: proposedOverloadedCount,
    overallUtilization: proposedOverallUtil,
    peakUtilization: proposedPeakUtil,
    peakEmployeeName: proposedPeakName,
    deliveryRisk: proposedDeliveryRisk,
    deliveryRiskScore: proposedDeliveryRiskScore,
    atRiskTasksCount: Math.max(currentDeliveryRisk.atRiskTasksCount - reassignments.length, 0),
  };

  const isFeasible = reassignments.length > 0 && proposedOverloadedCount === 0;

  const expectedImpact = {
    utilizationReductionPct: utilReduction,
    overloadedResolvedCount,
    riskScoreReduction: currentDeliveryRisk.overallRiskScore - proposedDeliveryRiskScore,
    hoursReallocated: totalHoursReallocated,
    summary:
      reassignments.length > 0
        ? `Rebalanced ${totalHoursReallocated}h across ${reassignments.length} task(s), reducing peak workload from ${currentPeakUtilization}% to ${proposedPeakUtil}% and resolving ${overloadedResolvedCount} overload bottleneck(s).`
        : 'Workload distribution is already within capacity limits.',
  };

  return {
    isFeasible,
    statusMessage: isFeasible
      ? `Optimal rebalancing found: ${reassignments.length} strategic task reallocation(s) eliminate all team overloads.`
      : reassignments.length > 0
      ? `Partial rebalancing found: reduced peak overload to ${proposedPeakUtil}%.`
      : 'No feasible rebalancing actions found under current skill constraints.',
    currentSummary,
    proposedSummary,
    expectedImpact,
    reassignments,
    beforeMembers,
    proposedMembers,
  };
};

/**
 * Apply the proposed reassignments to the actual database/memory store.
 */
export const applyRebalance = async (
  reassignments: Array<{ taskId: string; toEmployeeId: string }>
): Promise<{ success: boolean; appliedCount: number; message: string }> => {
  if (!Array.isArray(reassignments) || reassignments.length === 0) {
    return { success: false, appliedCount: 0, message: 'No reassignments provided to apply' };
  }

  let count = 0;
  for (const item of reassignments) {
    const updated = await taskService.updateTask(item.taskId, { assignee: item.toEmployeeId });
    if (updated) count++;
  }

  return {
    success: true,
    appliedCount: count,
    message: `Successfully applied ${count} task reassignment(s). Team workload has been rebalanced.`,
  };
};
