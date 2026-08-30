import { Request, Response } from 'express';
import * as simulationService from '../services/simulationService.js';

export const getPresets = async (_req: Request, res: Response): Promise<void> => {
  try {
    const presets = await simulationService.getSimulationPresets();
    res.status(200).json({
      success: true,
      count: presets.length,
      data: presets,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to load simulation presets',
      error: (error as Error).message,
    });
  }
};

export const runSimulation = async (req: Request, res: Response): Promise<void> => {
  try {
    const scenario = req.body;
    if (!scenario || !scenario.type) {
      res.status(400).json({
        success: false,
        message: 'Invalid scenario payload: scenario "type" is required',
      });
      return;
    }

    const result = await simulationService.runSimulation(scenario);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to run what-if simulation',
      error: (error as Error).message,
    });
  }
};

export const applyFix = async (req: Request, res: Response): Promise<void> => {
  try {
    const reassignments = req.body?.reassignments;
    if (!Array.isArray(reassignments) || reassignments.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Invalid request: "reassignments" array is required',
      });
      return;
    }

    const result = await simulationService.applySimulationFix(reassignments);
    res.status(200).json({
      success: result.success,
      appliedCount: result.appliedCount,
      message: result.message,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to apply simulation fix to live project',
      error: (error as Error).message,
    });
  }
};
