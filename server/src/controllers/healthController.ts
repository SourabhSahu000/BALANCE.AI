import { Request, Response } from 'express';
import { getDBStatus } from '../config/db.js';
import { getGeminiStatus } from '../config/gemini.js';

export const getHealthStatus = (_req: Request, res: Response): void => {
  const dbStatus = getDBStatus();
  const geminiStatus = getGeminiStatus();

  res.status(200).json({
    status: 'ok',
    app: 'BALANCE.AI',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    services: {
      database: {
        status: dbStatus
      },
      gemini: {
        configured: geminiStatus.configured
      }
    }
  });
};
