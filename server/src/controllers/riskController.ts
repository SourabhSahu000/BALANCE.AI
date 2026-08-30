import { Request, Response } from 'express';
import * as riskService from '../services/riskService.js';

export const getTaskRisks = async (req: Request, res: Response): Promise<void> => {
  try {
    const project = req.query.project ? String(req.query.project) : undefined;
    const taskRisks = await riskService.calculateTaskRisks(project);
    res.status(200).json({
      success: true,
      count: taskRisks.length,
      data: taskRisks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate task risks',
      error: (error as Error).message,
    });
  }
};

export const getProjectDeliveryRisk = async (_req: Request, res: Response): Promise<void> => {
  try {
    const deliveryRisk = await riskService.calculateProjectDeliveryRisk();
    res.status(200).json({
      success: true,
      data: deliveryRisk,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to calculate project delivery risk',
      error: (error as Error).message,
    });
  }
};
