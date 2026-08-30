import type { TeamMember } from './team';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TaskStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface TaskDependency {
  _id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
}

export interface Task {
  _id: string;
  title: string;
  description: string;
  project: string;
  assignee: TeamMember | string | null;
  requiredSkills: string[];
  estimatedHours: number;
  priority: TaskPriority;
  deadline: string | null;
  status: TaskStatus;
  dependencies: Array<TaskDependency | string>;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  project: string;
  assignee?: string | null;
  requiredSkills?: string[];
  estimatedHours: number;
  priority: TaskPriority;
  deadline?: string | null;
  status: TaskStatus;
  dependencies?: string[];
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  project?: string;
  assignee?: string | null;
  requiredSkills?: string[];
  estimatedHours?: number;
  priority?: TaskPriority;
  deadline?: string | null;
  status?: TaskStatus;
  dependencies?: string[];
}
