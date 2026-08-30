import { Request, Response } from 'express';
import * as aiService from '../services/aiService.js';

export const askQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const question = req.body?.question;
    if (!question || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({
        success: false,
        message: 'A valid "question" string is required in the request body',
      });
      return;
    }

    const aiResponse = await aiService.askAIAgent(question.trim());
    res.status(200).json({
      success: true,
      data: aiResponse,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process AI question',
      error: (error as Error).message,
    });
  }
};

export const getExecutiveInsights = async (_req: Request, res: Response): Promise<void> => {
  try {
    const insights = await aiService.getAIExecutiveInsights();
    res.status(200).json({
      success: true,
      data: insights,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve AI executive insights',
      error: (error as Error).message,
    });
  }
};

export const getAvailableTools = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    tools: [
      {
        name: 'get_team_workload',
        description: 'Retrieves current team capacity, total assigned hours, utilization percentages, and overloaded members count.',
      },
      {
        name: 'get_employee_details',
        description: 'Fetches detailed skills, weekly capacity, availability, and active assigned tasks for a specific team member.',
      },
      {
        name: 'get_task_details',
        description: 'Fetches details of a specific task including required skills, estimated effort hours, priority, and dependencies.',
      },
      {
        name: 'calculate_risk',
        description: 'Calculates project delivery risk score, bottleneck factors, approaching deadlines, and dependency blockers.',
      },
      {
        name: 'find_reassignment_candidates',
        description: 'Evaluates team members to find candidates capable of taking over a task based on skill matching and capacity headroom.',
      },
      {
        name: 'optimize_workload',
        description: 'Calculates the optimal task redistribution plan to eliminate overloads, reduce peak utilization, and minimize delivery risk.',
      },
      {
        name: 'simulate_scenario',
        description: 'Executes a pure non-destructive what-if scenario (e.g. employee absence or deadline compression) and calculates projected impact.',
      },
    ],
  });
};
