import path from 'path';
import fs from 'fs';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import healthRoutes from './routes/healthRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import workloadRoutes from './routes/workloadRoutes.js';
import riskRoutes from './routes/riskRoutes.js';
import rebalanceRoutes from './routes/rebalanceRoutes.js';
import simulationRoutes from './routes/simulationRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API Routes
app.use('/api', healthRoutes);
app.use('/api/team', teamRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/workload', workloadRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/rebalance', rebalanceRoutes);
app.use('/api/simulation', simulationRoutes);
app.use('/api/ai', aiRoutes);

// Static frontend serving & SPA fallback
const clientDistPath = fs.existsSync(path.resolve(__dirname, '../../client/dist'))
  ? path.resolve(__dirname, '../../client/dist')
  : path.resolve(process.cwd(), 'client/dist');

if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ success: false, error: 'API route not found' });
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  // Fallback if client dist is not built
  app.get('/', (_req, res) => {
    res.send('BALANCE.AI Server API running');
  });
}

// Start Server & DB connection
const startServer = async (): Promise<void> => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`[BALANCE.AI Server] Listening on port ${PORT}`);
    console.log(`[BALANCE.AI Server] Health: http://localhost:${PORT}/api/health`);
    console.log(`[BALANCE.AI Server] Workload: http://localhost:${PORT}/api/workload/team`);
    console.log(`[BALANCE.AI Server] Risk: http://localhost:${PORT}/api/risk/projects`);
    console.log(`[BALANCE.AI Server] Rebalance: http://localhost:${PORT}/api/rebalance/plan`);
    console.log(`[BALANCE.AI Server] Simulation: http://localhost:${PORT}/api/simulation/presets`);
    console.log(`[BALANCE.AI Server] AI: http://localhost:${PORT}/api/ai/insights`);
  });
};

startServer();

