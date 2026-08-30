import type { TeamMember, CreateTeamMemberInput, UpdateTeamMemberInput } from '../types/team';

const BASE_URL = '/api/team';

export const teamApi = {
  async getAll(): Promise<TeamMember[]> {
    const res = await fetch(BASE_URL);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch team members (${res.status})`);
    }
    const data = await res.json();
    return data.data || [];
  },

  async getById(id: string): Promise<TeamMember> {
    const res = await fetch(`${BASE_URL}/${id}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch team member (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async create(input: CreateTeamMemberInput): Promise<TeamMember> {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create team member (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async update(id: string, input: UpdateTeamMemberInput): Promise<TeamMember> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update team member (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to delete team member (${res.status})`);
    }
  },
};
