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

export interface DashboardAIInsight {
  headline: string;
  severity: 'low' | 'medium' | 'high';
  summary: string;
  recommendedAction: string;
  rebalanceAvailable: boolean;
  overloadedMemberNames: string[];
  metrics: {
    overloadedCount: number;
    teamUtilization: number;
    deliveryRisk: string;
    deliveryRiskScore: number;
  };
}
