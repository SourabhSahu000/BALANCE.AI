import type { TeamWorkloadSummary, EmployeeWorkload } from '../types/workload';

const BASE_URL = '/api/workload';

export const workloadApi = {
  async getTeamWorkload(): Promise<TeamWorkloadSummary> {
    const res = await fetch(`${BASE_URL}/team`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch team workload (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async getEmployeeWorkload(employeeId: string): Promise<EmployeeWorkload> {
    const res = await fetch(`${BASE_URL}/${employeeId}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch employee workload (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },
};
