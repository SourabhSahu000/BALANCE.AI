import { GoogleGenerativeAI, FunctionDeclaration, Tool, SchemaType } from '@google/generative-ai';
import { getGeminiClient } from '../config/gemini.js';
import * as workloadService from './workloadService.js';
import * as riskService from './riskService.js';
import * as rebalanceService from './rebalanceService.js';
import * as simulationService from './simulationService.js';
import * as teamService from './teamService.js';
import * as taskService from './taskService.js';

export interface ToolExecutionRecord {
  toolName: string;
  args: any;
  resultSummary: string;
  timestamp: string;
}

export interface AIResponsePayload {
  question: string;
  answer: string;
  toolsExecuted: ToolExecutionRecord[];
  engine: 'gemini-live' | 'deterministic-engine';
  suggestedActions: Array<{
    label: string;
    actionType: 'navigate' | 'rebalance' | 'simulate';
    targetTab: string;
    payload?: any;
  }>;
  keyMetrics?: {
    overloadedCount?: number;
    teamUtilization?: number;
    peakUtilization?: number;
    deliveryRisk?: string;
    deliveryRiskScore?: number;
  };
}

// 7 Required Gemini Tool Declarations
const toolDeclarations: FunctionDeclaration[] = [
  {
    name: 'get_team_workload',
    description: 'Retrieves current team capacity, total assigned hours, utilization percentages, and overloaded members count.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        employeeId: {
          type: SchemaType.STRING,
          description: 'Optional ID of a specific employee to check individual workload.',
        },
      },
    },
  },
  {
    name: 'get_employee_details',
    description: 'Fetches detailed skills, weekly capacity, availability, and active assigned tasks for a specific team member.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        nameOrId: {
          type: SchemaType.STRING,
          description: 'The name or ID of the team member.',
        },
      },
      required: ['nameOrId'],
    },
  },
  {
    name: 'get_task_details',
    description: 'Fetches details of a specific task including required skills, estimated effort hours, priority, deadline, and prerequisite dependencies.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        taskTitleOrId: {
          type: SchemaType.STRING,
          description: 'The title or ID of the task.',
        },
      },
      required: ['taskTitleOrId'],
    },
  },
  {
    name: 'calculate_risk',
    description: 'Calculates project delivery risk score, bottleneck factors, approaching deadlines, and dependency blockers.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        projectId: {
          type: SchemaType.STRING,
          description: 'Optional project name or ID to filter risk assessment.',
        },
      },
    },
  },
  {
    name: 'find_reassignment_candidates',
    description: 'Evaluates team members to find candidates capable of taking over a task or offloading an overloaded member based on skill matching and capacity headroom.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        taskId: {
          type: SchemaType.STRING,
          description: 'The task ID to find replacement candidates for.',
        },
        overloadedEmployeeId: {
          type: SchemaType.STRING,
          description: 'The overloaded employee ID seeking relief.',
        },
      },
    },
  },
  {
    name: 'optimize_workload',
    description: 'Calculates the optimal task redistribution plan to eliminate overloads, reduce peak utilization, and minimize delivery risk.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        protectCriticalTasks: {
          type: SchemaType.BOOLEAN,
          description: 'Whether critical priority tasks should avoid being moved.',
        },
      },
    },
  },
  {
    name: 'simulate_scenario',
    description: 'Executes a pure non-destructive what-if scenario (e.g. employee absence, capacity drop, or deadline compression) and calculates the projected impact.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        scenarioType: {
          type: SchemaType.STRING,
          description: 'Type of scenario: "employee_unavailable", "capacity_change", or "deadline_compression".',
        },
        targetEmployeeName: {
          type: SchemaType.STRING,
          description: 'Name of the employee involved in the scenario.',
        },
        availability: {
          type: SchemaType.NUMBER,
          description: 'New availability percentage (0 for fully unavailable).',
        },
        deadlineShiftDays: {
          type: SchemaType.NUMBER,
          description: 'Number of days deadline is moved (e.g. -3).',
        },
      },
      required: ['scenarioType'],
    },
  },
];

const tools: Tool[] = [{ functionDeclarations: toolDeclarations }];

/**
 * Backend Tool Execution Dispatcher
 */
export const executeTool = async (
  toolName: string,
  args: any
): Promise<{ data: any; summary: string }> => {
  switch (toolName) {
    case 'get_team_workload': {
      if (args?.employeeId) {
        const empWl = await workloadService.calculateEmployeeWorkload(args.employeeId);
        return {
          data: empWl,
          summary: empWl
            ? `${empWl.name}: ${empWl.utilization}% utilization (${empWl.assignedWorkload}h / ${empWl.effectiveCapacity}h, Status: ${empWl.status})`
            : 'Employee workload not found',
        };
      }
      const teamWl = await workloadService.calculateTeamWorkload();
      return {
        data: teamWl,
        summary: `Team utilization is ${teamWl.overallUtilization}%. Total assigned: ${teamWl.totalAssignedWorkload}h / ${teamWl.totalEffectiveCapacity}h cap. Overloaded members: ${teamWl.overloadedCount}.`,
      };
    }

    case 'get_employee_details': {
      const allMembers = await teamService.getAllTeamMembers();
      const query = (args?.nameOrId || '').toLowerCase().trim();
      const member = allMembers.find(
        (m) =>
          m._id.toString() === args?.nameOrId ||
          m.name.toLowerCase().includes(query) ||
          m.role.toLowerCase().includes(query)
      );

      if (!member) {
        return { data: null, summary: `Employee "${args?.nameOrId}" not found in roster.` };
      }

      const wl = await workloadService.calculateEmployeeWorkload(member._id.toString());
      return {
        data: { member, workload: wl },
        summary: `${member.name} (${member.role}, ${member.skillLevel}): ${wl?.utilization || 0}% utilization, ${wl?.activeTaskCount || 0} active tasks, Skills: ${(member.skills || []).join(', ')}.`,
      };
    }

    case 'get_task_details': {
      const allTasks = await taskService.getAllTasks();
      const query = (args?.taskTitleOrId || '').toLowerCase().trim();
      const task = allTasks.find(
        (t) =>
          t._id.toString() === args?.taskTitleOrId ||
          t.title.toLowerCase().includes(query)
      );

      if (!task) {
        return { data: null, summary: `Task "${args?.taskTitleOrId}" not found in registry.` };
      }

      const assigneeName =
        typeof task.assignee === 'object' && task.assignee !== null
          ? task.assignee.name
          : 'Unassigned';

      return {
        data: task,
        summary: `Task "${task.title}": ${task.estimatedHours}h, Priority: ${task.priority}, Assignee: ${assigneeName}, Status: ${task.status}, Skills required: ${(task.requiredSkills || []).join(', ')}.`,
      };
    }

    case 'calculate_risk': {
      const deliveryRisk = await riskService.calculateProjectDeliveryRisk();
      return {
        data: deliveryRisk,
        summary: `Delivery Risk: ${deliveryRisk.overallRisk} (${deliveryRisk.overallRiskScore}/100). At-risk tasks: ${deliveryRisk.atRiskTasksCount}. Overloaded members: ${deliveryRisk.overloadedMembersCount}.`,
      };
    }

    case 'find_reassignment_candidates': {
      const candidates = await rebalanceService.findReassignmentCandidates(
        args?.taskId,
        args?.overloadedEmployeeId
      );
      const topCandidates = candidates.slice(0, 3);
      return {
        data: candidates,
        summary: `Evaluated ${candidates.length} candidates. Top candidate: ${topCandidates[0]?.employeeName || 'None'} (Suitability: ${topCandidates[0]?.suitabilityScore || 0}/100, Matched skills: ${topCandidates[0]?.matchedSkills.join(', ') || 'None'}).`,
      };
    }

    case 'optimize_workload': {
      const plan = await rebalanceService.optimizeWorkload({
        protectCriticalTasks: args?.protectCriticalTasks,
      });
      return {
        data: plan,
        summary: `Optimization ${plan.isFeasible ? 'Feasible' : 'Generated'}: ${plan.reassignments.length} reallocations reduce peak utilization from ${plan.currentSummary.peakUtilization}% to ${plan.proposedSummary.peakUtilization}%. Overloads resolved: ${plan.expectedImpact.overloadedResolvedCount}.`,
      };
    }

    case 'simulate_scenario': {
      const allMembers = await teamService.getAllTeamMembers();
      let targetEmpId = undefined;
      if (args?.targetEmployeeName) {
        const match = allMembers.find((m) =>
          m.name.toLowerCase().includes(args.targetEmployeeName.toLowerCase())
        );
        if (match) targetEmpId = match._id.toString();
      }

      const simResult = await simulationService.runSimulation({
        type: (args?.scenarioType as any) || 'employee_unavailable',
        title: `What happens if ${args?.targetEmployeeName || 'team member'} becomes unavailable?`,
        targetEmployeeId: targetEmpId,
        targetEmployeeName: args?.targetEmployeeName,
        newAvailability: args?.availability !== undefined ? args.availability : 0,
        deadlineShiftDays: args?.deadlineShiftDays,
      });

      return {
        data: simResult,
        summary: `Simulation complete: Severity ${simResult.simulatedImpact.severityLevel}. Orphaned work: ${simResult.simulatedImpact.orphanedHours}h. Resulting delivery risk: ${simResult.simulatedImpact.deliveryRisk} (${simResult.simulatedImpact.deliveryRiskScore}/100).`,
      };
    }

    default:
      throw new Error(`Unknown tool: ${toolName}`);
  }
};

/**
 * Deterministic Semantic Reasoning Engine (Fallback and High-Precision Solver)
 */
export const runDeterministicReasoning = async (
  question: string
): Promise<AIResponsePayload> => {
  const qLower = question.toLowerCase();
  const toolsExecuted: ToolExecutionRecord[] = [];

  // Determine intent
  if (
    qLower.includes('overload') ||
    qLower.includes('who is overloaded') ||
    qLower.includes('why is') ||
    qLower.includes('utilization') ||
    qLower.includes('capacity')
  ) {
    // Intent 1: Overload Analysis
    const [wlTool, riskTool] = await Promise.all([
      executeTool('get_team_workload', {}),
      executeTool('calculate_risk', {}),
    ]);

    toolsExecuted.push({
      toolName: 'get_team_workload',
      args: {},
      resultSummary: wlTool.summary,
      timestamp: new Date().toISOString(),
    });

    toolsExecuted.push({
      toolName: 'calculate_risk',
      args: {},
      resultSummary: riskTool.summary,
      timestamp: new Date().toISOString(),
    });

    const teamWl = wlTool.data as workloadService.TeamWorkloadSummary;
    const riskSummary = riskTool.data as riskService.ProjectDeliveryRiskSummary;

    const overloaded = teamWl.members.filter((m) => m.status === 'Overloaded');
    let answerText = '';

    if (overloaded.length > 0) {
      const topOverloaded = overloaded[0];
      answerText = `### Workload Imbalance Detected\n\n` +
        `**${overloaded.length} team member(s) currently operate above maximum capacity:**\n\n` +
        overloaded
          .map(
            (m) =>
              `- **${m.name}** (${m.role}): **${m.utilization}% utilization** with **${m.assignedWorkload}h active workload** against **${m.effectiveCapacity}h effective capacity** (${Math.abs(m.remainingCapacity)}h capacity deficit across ${m.activeTaskCount} active tasks).`
          )
          .join('\n') +
        `\n\n#### Primary Root Cause:\n` +
        `- **Task Concentration**: ${topOverloaded.name} has been assigned multiple concurrent high-effort deliverables (${topOverloaded.tasks.map((t) => `"${t.title}" [${t.estimatedHours}h]`).join(', ')}).\n` +
        `- **Delivery Risk Impact**: This imbalance drives the current project delivery risk score to **${riskSummary.overallRiskScore}/100 (${riskSummary.overallRisk} Risk)**.\n\n` +
        `**Recommended Action**: Execute workload rebalancing to transfer compatible non-critical tasks to available team members.`;
    } else {
      answerText = `### Team Capacity Status: Optimal\n\n` +
        `All **${teamWl.members.length} team members** are currently operating within healthy capacity thresholds (overall team utilization: **${teamWl.overallUtilization}%**).\n\n` +
        teamWl.members
          .map((m) => `- **${m.name}**: ${m.utilization}% utilization (${m.remainingCapacity}h remaining buffer, Status: ${m.status})`)
          .join('\n');
    }

    return {
      question,
      answer: answerText,
      toolsExecuted,
      engine: 'deterministic-engine',
      suggestedActions: [
        { label: 'View Rebalancing Plan', actionType: 'navigate', targetTab: 'rebalance' },
        { label: 'Inspect Team Workload', actionType: 'navigate', targetTab: 'overview' },
      ],
      keyMetrics: {
        overloadedCount: teamWl.overloadedCount,
        teamUtilization: teamWl.overallUtilization,
        deliveryRisk: riskSummary.overallRisk,
        deliveryRiskScore: riskSummary.overallRiskScore,
      },
    };
  }

  if (
    qLower.includes('rebalance') ||
    qLower.includes('redistribute') ||
    qLower.includes('how can we') ||
    qLower.includes('optimize') ||
    qLower.includes('fix workload')
  ) {
    // Intent 2: Rebalancing Recommendation
    const [optTool, riskTool] = await Promise.all([
      executeTool('optimize_workload', { protectCriticalTasks: qLower.includes('critical') }),
      executeTool('calculate_risk', {}),
    ]);

    toolsExecuted.push({
      toolName: 'optimize_workload',
      args: { protectCriticalTasks: qLower.includes('critical') },
      resultSummary: optTool.summary,
      timestamp: new Date().toISOString(),
    });

    toolsExecuted.push({
      toolName: 'calculate_risk',
      args: {},
      resultSummary: riskTool.summary,
      timestamp: new Date().toISOString(),
    });

    const plan = optTool.data as rebalanceService.RebalancePlan;

    let answerText = `### AI Workload Rebalancing Plan\n\n`;

    if (plan.reassignments.length > 0) {
      answerText += `**${plan.statusMessage}**\n\n` +
        `#### Before vs. After Comparison:\n` +
        `| Metric | Before Rebalance | After Proposed Rebalance | Expected Impact |\n` +
        `| :--- | :--- | :--- | :--- |\n` +
        `| **Peak Utilization** | **${plan.currentSummary.peakUtilization}%** (${plan.currentSummary.peakEmployeeName}) | **${plan.proposedSummary.peakUtilization}%** (${plan.proposedSummary.peakEmployeeName}) | **-${plan.expectedImpact.utilizationReductionPct}% peak reduction** |\n` +
        `| **Overloaded Members** | **${plan.currentSummary.overloadedCount}** member(s) | **${plan.proposedSummary.overloadedCount}** member(s) | **-${plan.expectedImpact.overloadedResolvedCount} overloads resolved** |\n` +
        `| **Project Delivery Risk** | **${plan.currentSummary.deliveryRisk}** (${plan.currentSummary.deliveryRiskScore}/100) | **${plan.proposedSummary.deliveryRisk}** (${plan.proposedSummary.deliveryRiskScore}/100) | **-${plan.expectedImpact.riskScoreReduction} risk score drop** |\n\n` +
        `#### Recommended Task Reallocations:\n` +
        plan.reassignments
          .map(
            (r, i) =>
              `${i + 1}. **Move "${r.taskTitle}" (${r.estimatedHours} hrs)**:\n` +
              `   - **From**: ${r.fromEmployeeName} (${r.fromUtilizationBefore}% → **${r.fromUtilizationAfter}%**)\n` +
              `   - **To**: ${r.toEmployeeName} (${r.toUtilizationBefore}% → **${r.toUtilizationAfter}%**)\n` +
              `   - **Skills Matched**: \`${r.matchedSkills.join(', ') || 'Verified'}\`\n` +
              `   - **Rationale**: ${r.reason}`
          )
          .join('\n\n') +
        `\n\n*Click **Apply Rebalancing** in the Rebalance tab to commit these changes to your active project.*`;
    } else {
      answerText += `Team workload is currently in an optimal state. No task redistributions are required.`;
    }

    return {
      question,
      answer: answerText,
      toolsExecuted,
      engine: 'deterministic-engine',
      suggestedActions: [
        { label: 'Apply Rebalancing', actionType: 'navigate', targetTab: 'rebalance' },
        { label: 'View Tasks', actionType: 'navigate', targetTab: 'tasks' },
      ],
      keyMetrics: {
        overloadedCount: plan.proposedSummary.overloadedCount,
        peakUtilization: plan.proposedSummary.peakUtilization,
        deliveryRisk: plan.proposedSummary.deliveryRisk,
        deliveryRiskScore: plan.proposedSummary.deliveryRiskScore,
      },
    };
  }

  if (
    qLower.includes('what happens if') ||
    qLower.includes('unavailable') ||
    qLower.includes('leave') ||
    qLower.includes('simulate') ||
    qLower.includes('what if')
  ) {
    // Intent 3: What-If Simulation
    const allMembers = await teamService.getAllTeamMembers();
    let targetName = 'Rahul Verma';
    for (const m of allMembers) {
      if (qLower.includes(m.name.toLowerCase()) || qLower.includes(m.name.split(' ')[0].toLowerCase())) {
        targetName = m.name;
        break;
      }
    }

    const simTool = await executeTool('simulate_scenario', {
      scenarioType: 'employee_unavailable',
      targetEmployeeName: targetName,
      availability: 0,
    });

    toolsExecuted.push({
      toolName: 'simulate_scenario',
      args: { scenarioType: 'employee_unavailable', targetEmployeeName: targetName, availability: 0 },
      resultSummary: simTool.summary,
      timestamp: new Date().toISOString(),
    });

    const simResult = simTool.data as simulationService.SimulationResult;

    let answerText = `### What-If Simulation: ${targetName} Becomes Unavailable\n\n` +
      `**Simulated Severity: ${simResult.simulatedImpact.severityLevel}**\n\n` +
      `#### Calculated Impact:\n` +
      simResult.simulatedImpact.impactNotes.map((n) => `- ${n}`).join('\n') +
      `\n\n` +
      `| Metric | Baseline Current | Simulated Constraint | Delta |\n` +
      `| :--- | :--- | :--- | :--- |\n` +
      `| **Delivery Risk** | **${simResult.baseline.deliveryRisk}** (${simResult.baseline.deliveryRiskScore}/100) | **${simResult.simulatedImpact.deliveryRisk}** (${simResult.simulatedImpact.deliveryRiskScore}/100) | **+${simResult.simulatedImpact.deliveryRiskScore - simResult.baseline.deliveryRiskScore} pts spike** |\n` +
      `| **Orphaned Load** | 0 hrs | **${simResult.simulatedImpact.orphanedHours} hrs** (${simResult.simulatedImpact.affectedTasksCount} tasks) | Immediate deficit |\n` +
      `| **Team Utilization** | ${simResult.baseline.overallUtilization}% | **${simResult.simulatedImpact.overallUtilization}%** | Bandwidth compression |\n\n` +
      `#### Alternative Reallocation Plan:\n` +
      (simResult.recommendedAlternative.reassignments.length > 0
        ? simResult.recommendedAlternative.reassignments
            .map(
              (r, i) =>
                `${i + 1}. Move **"${r.taskTitle}" (${r.estimatedHours}h)** → **${r.toEmployeeName}** (Projected util: **${r.projectedUtilization}%**, Matched: \`${r.matchedSkills.join(', ')}\`)`
            )
            .join('\n')
        : 'Team capacity buffer can absorb remaining tasks without emergency reallocations.') +
      `\n\n*This simulation is non-destructive. Open the Simulations tab to apply or discard.*`;

    return {
      question,
      answer: answerText,
      toolsExecuted,
      engine: 'deterministic-engine',
      suggestedActions: [
        { label: 'Open Simulations Tab', actionType: 'navigate', targetTab: 'simulations' },
        { label: 'Review Team Roster', actionType: 'navigate', targetTab: 'team' },
      ],
      keyMetrics: {
        deliveryRisk: simResult.simulatedImpact.deliveryRisk,
        deliveryRiskScore: simResult.simulatedImpact.deliveryRiskScore,
      },
    };
  }

  // Intent 4: General Delivery Risk & Status Overview
  const [riskTool, wlTool] = await Promise.all([
    executeTool('calculate_risk', {}),
    executeTool('get_team_workload', {}),
  ]);

  toolsExecuted.push({
    toolName: 'calculate_risk',
    args: {},
    resultSummary: riskTool.summary,
    timestamp: new Date().toISOString(),
  });

  toolsExecuted.push({
    toolName: 'get_team_workload',
    args: {},
    resultSummary: wlTool.summary,
    timestamp: new Date().toISOString(),
  });

  const riskSummary = riskTool.data as riskService.ProjectDeliveryRiskSummary;
  const teamWl = wlTool.data as workloadService.TeamWorkloadSummary;

  const answerText = `### Project Health & Delivery Intelligence\n\n` +
    `**Overall Delivery Risk: ${riskSummary.overallRisk} (${riskSummary.overallRiskScore}/100)**\n\n` +
    `#### Key Project Signals:\n` +
    `- **Active Deliverables**: ${riskSummary.activeTasks} active tasks (${riskSummary.completedTasks} completed).\n` +
    `- **At-Risk Tasks**: **${riskSummary.atRiskTasksCount} deliverables** flagged with deadline, skill, or dependency risks.\n` +
    `- **Capacity Deficit**: **${riskSummary.capacityDeficitHours} hours** overload across **${riskSummary.overloadedMembersCount} member(s)**.\n` +
    `- **Overall Team Utilization**: **${teamWl.overallUtilization}%** (${teamWl.totalAssignedWorkload}h assigned / ${teamWl.totalEffectiveCapacity}h capacity).\n\n` +
    `#### Systemic Risk Factors:\n` +
    riskSummary.primaryRiskFactors.map((f) => `- ${f}`).join('\n');

  return {
    question,
    answer: answerText,
    toolsExecuted,
    engine: 'deterministic-engine',
    suggestedActions: [
      { label: 'Check AI Rebalance', actionType: 'navigate', targetTab: 'rebalance' },
      { label: 'View Tasks at Risk', actionType: 'navigate', targetTab: 'tasks' },
    ],
    keyMetrics: {
      deliveryRisk: riskSummary.overallRisk,
      deliveryRiskScore: riskSummary.overallRiskScore,
      overloadedCount: teamWl.overloadedCount,
      teamUtilization: teamWl.overallUtilization,
    },
  };
};

/**
 * Main AI Agent Query Handler
 * Uses live Gemini tool-calling when configured, with graceful deterministic fallback.
 */
export const askAIAgent = async (question: string): Promise<AIResponsePayload> => {
  const geminiClient = getGeminiClient();

  if (!geminiClient) {
    return await runDeterministicReasoning(question);
  }

  try {
    const model = geminiClient.getGenerativeModel({
      model: 'gemini-1.5-flash',
      tools: tools,
      systemInstruction:
        'You are the executive reasoning core of BALANCE.AI, a B2B SaaS workload intelligence system for project managers.\n' +
        'CRITICAL RULE: You reason, but backend tools calculate. Never invent numbers, workload percentages, capacity, or recommendations.\n' +
        'Always invoke the relevant tools first to obtain calculated ground-truth data.\n' +
        'Format responses clearly with concise markdown, highlighting metric deltas, root causes, and actionable manager recommendations.',
    });

    const chat = model.startChat();
    let result = await chat.sendMessage(question);
    const toolsExecuted: ToolExecutionRecord[] = [];

    // Process potential function calls in a loop (up to 3 turns)
    let turns = 0;
    while (result.response.functionCalls() && turns < 3) {
      turns++;
      const functionCalls = result.response.functionCalls()!;
      const functionResponses: any[] = [];

      for (const call of functionCalls) {
        const toolRes = await executeTool(call.name, call.args);
        toolsExecuted.push({
          toolName: call.name,
          args: call.args,
          resultSummary: toolRes.summary,
          timestamp: new Date().toISOString(),
        });

        functionResponses.push({
          functionResponse: {
            name: call.name,
            response: { output: toolRes.data },
          },
        });
      }

      result = await chat.sendMessage(functionResponses);
    }

    const answerText = result.response.text();

    return {
      question,
      answer: answerText,
      toolsExecuted,
      engine: 'gemini-live',
      suggestedActions: [
        { label: 'View Rebalancing Plan', actionType: 'navigate', targetTab: 'rebalance' },
        { label: 'Explore Simulations', actionType: 'navigate', targetTab: 'simulations' },
      ],
    };
  } catch (error) {
    console.warn('[AIAgent] Gemini API invocation note, falling back to deterministic reasoning:', (error as Error).message);
    return await runDeterministicReasoning(question);
  }
};
