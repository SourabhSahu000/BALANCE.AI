import type { Task, CreateTaskInput, UpdateTaskInput } from '../types/task';

const BASE_URL = '/api/tasks';

export const taskApi = {
  async getAll(): Promise<Task[]> {
    const res = await fetch(BASE_URL);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch tasks (${res.status})`);
    }
    const data = await res.json();
    return data.data || [];
  },

  async getById(id: string): Promise<Task> {
    const res = await fetch(`${BASE_URL}/${id}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to fetch task (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async create(input: CreateTaskInput): Promise<Task> {
    const res = await fetch(BASE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to create task (${res.status})`);
    }
    const data = await res.json();
    return data.data;
  },

  async update(id: string, input: UpdateTaskInput): Promise<Task> {
    const res = await fetch(`${BASE_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update task (${res.status})`);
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
      throw new Error(err.message || `Failed to delete task (${res.status})`);
    }
  },
};
