import { Request, Response } from 'express';
import * as rebalanceService from '../services/rebalanceService.js';

export const getRebalancePlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const protectCritical = req.query.protectCritical === 'true';
    const plan = await rebalanceService.optimizeWorkload({ protectCriticalTasks: protectCritical });
    res.status(200).json({
      success: true,
      data: plan,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate workload rebalancing plan',
      error: (error as Error).message,
    });
  }
};

export const findCandidates = async (req: Request, res: Response): Promise<void> => {
  try {
    const taskId = req.body?.taskId || (req.query?.taskId as string);
    const employeeId = req.body?.employeeId || (req.query?.employeeId as string);

    const candidates = await rebalanceService.findReassignmentCandidates(taskId, employeeId);
    res.status(200).json({
      success: true,
      count: candidates.length,
      data: candidates,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to find reassignment candidates',
      error: (error as Error).message,
    });
  }
};

export const applyRebalance = async (req: Request, res: Response): Promise<void> => {
  try {
    const reassignments = req.body?.reassignments;
    if (!Array.isArray(reassignments) || reassignments.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid request: "reassignments" array is required',
      });
      return;
    }

    const result = await rebalanceService.applyRebalance(reassignments);
    res.status(200).json({
      success: result.success,
      appliedCount: result.appliedCount,
      message: result.message,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to apply rebalance actions',
      error: (error as Error).message,
    });
  }
};
