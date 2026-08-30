import type { RebalancePlan, ReassignmentCandidate } from '../types/rebalance';

const BASE_URL = '/api/rebalance';

export const rebalanceApi = {
  async getPlan(protectCritical?: boolean): Promise<RebalancePlan> {
    const query = protectCritical ? '?protectCritical=true' : '';
    const res = await fetch(`${BASE_URL}/plan${query}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch rebalancing plan (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async findCandidates(taskId?: string, employeeId?: string): Promise<ReassignmentCandidate[]> {
    const res = await fetch(`${BASE_URL}/candidates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId, employeeId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to find reassignment candidates (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async applyRebalance(
    reassignments: Array<{ taskId: string; toEmployeeId: string }>
  ): Promise<{ success: boolean; appliedCount: number; message: string }> {
    const res = await fetch(`${BASE_URL}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reassignments }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to apply rebalance actions (${res.status})`);
    }
    return await res.json();
  },
};
