import type { SimulationScenarioInput, SimulationResult } from '../types/simulation';

const BASE_URL = '/api/simulation';

export const simulationApi = {
  async getPresets(): Promise<SimulationScenarioInput[]> {
    const res = await fetch(`${BASE_URL}/presets`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch simulation presets (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async runSimulation(scenario: SimulationScenarioInput): Promise<SimulationResult> {
    const res = await fetch(`${BASE_URL}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(scenario),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to execute simulation (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async applyFix(
    reassignments: Array<{ taskId: string; toEmployeeId: string }>
  ): Promise<{ success: boolean; appliedCount: number; message: string }> {
    const res = await fetch(`${BASE_URL}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reassignments }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to apply simulation fix (${res.status})`);
    }
    return await res.json();
  },
};
