import type { AIResponsePayload, DashboardAIInsight } from '../types/ai';

const BASE_URL = '/api/ai';

export const aiApi = {
  async askQuestion(question: string): Promise<AIResponsePayload> {
    const res = await fetch(`${BASE_URL}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to query AI Agent (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async getExecutiveInsights(): Promise<DashboardAIInsight> {
    const res = await fetch(`${BASE_URL}/insights`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch executive AI insights (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async getTools(): Promise<Array<{ name: string; description: string }>> {
    const res = await fetch(`${BASE_URL}/tools`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch available AI tools (${res.status})`);
    }
    const data = await res.json();
    return data.tools;
  },
};
