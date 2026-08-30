# BALANCE.AI — AI-Powered Workload Intelligence & Task Rebalancing

BALANCE.AI is an AI-powered workload intelligence and task rebalancing application for team/project managers.

## Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React
- **Backend**: Node.js, Express, TypeScript
- **Database**: MongoDB (Mongoose)
- **AI Layer**: Google Gemini API

## Setup Instructions

1. Install dependencies:
   ```bash
   npm run install:all
   ```

2. Configure Environment Variables:
   Copy `.env.example` to `server/.env` and update the values.

3. Run in Development Mode:
   ```bash
   npm run dev
   ```

4. Health Check Endpoint:
   Access `http://localhost:5000/api/health` to verify server status.
