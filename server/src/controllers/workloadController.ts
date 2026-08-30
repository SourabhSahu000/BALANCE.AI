import { Request, Response } from 'express';
import * as workloadService from '../services/workloadService.js';

export const getTeamWorkload = async (_req: Request, res: Response): Promise<void> => {
  try {
    const summary = await workloadService.calculateTeamWorkload();
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate team workload',
      error: (error as Error).message,
    });
  }
};

export const getEmployeeWorkload = async (req: Request, res: Response): Promise<void> => {
  try {
    const employeeId = String(req.params.employeeId);
    const workload = await workloadService.calculateEmployeeWorkload(employeeId);

    if (!workload) {
      res.status(404).json({
        success: false,
        message: `Team member with ID ${employeeId} not found`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: workload,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate employee workload',
      error: (error as Error).message,
    });
  }
};
