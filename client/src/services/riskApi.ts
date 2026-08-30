import type { ProjectDeliveryRiskSummary, TaskRiskAssessment } from '../types/risk';

const BASE_URL = '/api/risk';

export const riskApi = {
  async getProjectDeliveryRisk(): Promise<ProjectDeliveryRiskSummary> {
    const res = await fetch(`${BASE_URL}/projects`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch project delivery risk (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async getTaskRisks(project?: string): Promise<TaskRiskAssessment[]> {
    const url = project
      ? `${BASE_URL}/tasks?project=${encodeURIComponent(project)}`
      : `${BASE_URL}/tasks`;
    const res = await fetch(url);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch task risks (${res.status})`);
    }
    const data = await res.json();
    return data.data || [];
  },
};
