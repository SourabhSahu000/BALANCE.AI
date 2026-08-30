import mongoose from 'mongoose';
import { Task, ITask, TaskPriority, TaskStatus } from '../models/Task.js';
import * as teamService from './teamService.js';

export interface CreateTaskDTO {
  title: string;
  description?: string;
  project?: string;
  assignee?: string | null;
  requiredSkills?: string[];
  estimatedHours: number;
  priority?: TaskPriority;
  deadline?: Date | string | null;
  status?: TaskStatus;
  dependencies?: string[];
}

export interface UpdateTaskDTO {
  title?: string;
  description?: string;
  project?: string;
  assignee?: string | null;
  requiredSkills?: string[];
  estimatedHours?: number;
  priority?: TaskPriority;
  deadline?: Date | string | null;
  status?: TaskStatus;
  dependencies?: string[];
}

// In-Memory fallback store with realistic initial tasks
let inMemoryTasks: Array<any> = [
  {
    _id: 'task-seed-1',
    title: 'Core System Architecture & Microservices Design',
    description: 'Define distributed services boundary, high-availability data replication, and security policies.',
    project: 'Core Platform',
    assignee: 'seed-1',
    requiredSkills: ['Architecture', 'Node.js', 'TypeScript'],
    estimatedHours: 18,
    priority: 'High',
    deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
    status: 'In Progress',
    dependencies: [],
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
  {
    _id: 'task-seed-2',
    title: 'Backend API Gateway & Authentication Service',
    description: 'Implement JWT auth, token revocation, rate limiting, and centralized routing proxies.',
    project: 'Core Platform',
    assignee: 'seed-1',
    requiredSkills: ['Node.js', 'Express', 'TypeScript'],
    estimatedHours: 20,
    priority: 'Critical',
    deadline: new Date(Date.now() + 6 * 24 * 60 * 60 * 1000),
    status: 'In Progress',
    dependencies: ['task-seed-1'],
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
  {
    _id: 'task-seed-3',
    title: 'API Testing & Backend Verification Suite',
    description: 'Comprehensive integration test suite covering REST contracts, load testing, and edge assertions.',
    project: 'Core Platform',
    assignee: 'seed-1',
    requiredSkills: ['API Testing', 'Node.js', 'TypeScript'],
    estimatedHours: 17,
    priority: 'High',
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    status: 'In Progress',
    dependencies: ['task-seed-2'],
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
  {
    _id: 'task-seed-4',
    title: 'Database Schema Optimization & Query Indexing',
    description: 'Index high-throughput workload queries and setup schema validation pipelines.',
    project: 'Core Platform',
    assignee: 'seed-2',
    requiredSkills: ['MongoDB', 'Node.js', 'Express'],
    estimatedHours: 16,
    priority: 'High',
    deadline: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000),
    status: 'In Progress',
    dependencies: ['task-seed-1'],
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
  {
    _id: 'task-seed-5',
    title: 'Develop Responsive SaaS Dashboard & Management UI',
    description: 'Build executive workload intelligence, interactive analytics charts, and rebalancing tables.',
    project: 'Web Application',
    assignee: 'seed-3',
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'UI/UX'],
    estimatedHours: 20,
    priority: 'Critical',
    deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    status: 'In Progress',
    dependencies: ['task-seed-2'],
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
  {
    _id: 'task-seed-6',
    title: 'End-to-End Automation & Quality Assurance Suite',
    description: 'Automate test cases for task validation, team assignment, and error recovery handling.',
    project: 'Quality Assurance',
    assignee: 'seed-4',
    requiredSkills: ['API Testing', 'Automation', 'Manual Testing'],
    estimatedHours: 14,
    priority: 'Medium',
    deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
    status: 'In Progress',
    dependencies: ['task-seed-5'],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    _id: 'task-seed-7',
    title: 'CI/CD Pipeline & Production Containerization',
    description: 'Configure TypeScript build targets, Vite production bundle, and CORS security headers.',
    project: 'Infrastructure',
    assignee: 'seed-2',
    requiredSkills: ['Architecture', 'Node.js'],
    estimatedHours: 12,
    priority: 'Medium',
    deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
    status: 'Completed',
    dependencies: [],
    createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(),
  },
];

const isDBConnected = (): boolean => mongoose.connection.readyState === 1;

// Helper to populate in-memory task references
const populateInMemoryTask = async (task: any) => {
  const allEmployees = await teamService.getAllTeamMembers();
  const assigneeObj = task.assignee
    ? allEmployees.find((e) => e._id.toString() === task.assignee.toString()) || null
    : null;

  const depObjs = Array.isArray(task.dependencies)
    ? inMemoryTasks
        .filter((t) => task.dependencies.map((d: any) => d.toString()).includes(t._id.toString()))
        .map((t) => ({ _id: t._id, title: t.title, status: t.status, priority: t.priority }))
    : [];

  return {
    ...task,
    assignee: assigneeObj,
    dependencies: depObjs,
  };
};

export const getAllTasks = async (): Promise<any[]> => {
  if (isDBConnected()) {
    try {
      const count = await Task.countDocuments();
      if (count === 0) {
        // Seed initial tasks if DB is empty
        const allEmployees = await teamService.getAllTeamMembers();
        const empMapByName = new Map<string, any>();
        allEmployees.forEach((e) => empMapByName.set(e.name, e._id));
        
        await Task.insertMany(
          inMemoryTasks.map(({ _id, assignee, ...rest }) => {
            let realAssigneeId: any = null;
            if (assignee === 'seed-1') realAssigneeId = empMapByName.get('Sourabh Sharma') || allEmployees[0]?._id;
            else if (assignee === 'seed-2') realAssigneeId = empMapByName.get('Rahul Verma') || allEmployees[1]?._id;
            else if (assignee === 'seed-3') realAssigneeId = empMapByName.get('Ankit Patel') || allEmployees[2]?._id;
            else if (assignee === 'seed-4') realAssigneeId = empMapByName.get('Priya Nair') || allEmployees[3]?._id;
            return {
              ...rest,
              assignee: realAssigneeId || null,
              dependencies: [],
            };
          })
        );
      }
      return await Task.find()
        .populate('assignee', 'name role skillLevel availability weeklyCapacity')
        .populate('dependencies', 'title status priority')
        .sort({ createdAt: -1 });
    } catch (error) {
      console.warn('[taskService] DB query failed, falling back to memory store:', (error as Error).message);
    }
  }

  const populated = await Promise.all(inMemoryTasks.map((t) => populateInMemoryTask(t)));
  return populated;
};

export const getTaskById = async (id: string): Promise<any | null> => {
  if (isDBConnected()) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const task = await Task.findById(id)
          .populate('assignee', 'name role skillLevel availability weeklyCapacity')
          .populate('dependencies', 'title status priority');
        if (task) return task;
      }
    } catch (error) {
      console.warn('[taskService] DB findById failed:', (error as Error).message);
    }
  }

  const found = inMemoryTasks.find((t) => t._id.toString() === id.toString());
  if (found) {
    return await populateInMemoryTask(found);
  }
  return null;
};

export const createTask = async (data: CreateTaskDTO): Promise<any> => {
  const skills = Array.isArray(data.requiredSkills)
    ? data.requiredSkills.map((s) => s.trim()).filter(Boolean)
    : [];

  const dependencies = Array.isArray(data.dependencies)
    ? data.dependencies.map((d) => d.toString()).filter(Boolean)
    : [];

  let assigneeId: any = null;
  if (data.assignee && data.assignee !== 'unassigned' && data.assignee !== '') {
    assigneeId = data.assignee;
  }

  const taskData = {
    title: data.title.trim(),
    description: data.description ? data.description.trim() : '',
    project: data.project && data.project.trim() ? data.project.trim() : 'Core Platform',
    assignee: assigneeId,
    requiredSkills: skills,
    estimatedHours: Number(data.estimatedHours) || 8,
    priority: data.priority || 'Medium',
    deadline: data.deadline ? new Date(data.deadline) : null,
    status: data.status || 'Not Started',
    dependencies,
  };

  if (isDBConnected()) {
    try {
      const newTask = new Task(taskData);
      const saved = await newTask.save();
      return await Task.findById(saved._id)
        .populate('assignee', 'name role skillLevel availability weeklyCapacity')
        .populate('dependencies', 'title status priority');
    } catch (error) {
      console.warn('[taskService] DB save failed, falling back to memory store:', (error as Error).message);
    }
  }

  const memoryEntry = {
    _id: 'task-' + Date.now(),
    ...taskData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  inMemoryTasks.unshift(memoryEntry);
  return await populateInMemoryTask(memoryEntry);
};

export const updateTask = async (id: string, data: UpdateTaskDTO): Promise<any | null> => {
  const updatePayload: any = {};
  if (data.title !== undefined) updatePayload.title = data.title.trim();
  if (data.description !== undefined) updatePayload.description = data.description.trim();
  if (data.project !== undefined) updatePayload.project = data.project.trim();
  if (data.assignee !== undefined) {
    updatePayload.assignee =
      data.assignee && data.assignee !== 'unassigned' && data.assignee !== ''
        ? data.assignee
        : null;
  }
  if (data.requiredSkills !== undefined) {
    updatePayload.requiredSkills = Array.isArray(data.requiredSkills)
      ? data.requiredSkills.map((s) => s.trim()).filter(Boolean)
      : [];
  }
  if (data.estimatedHours !== undefined) updatePayload.estimatedHours = Number(data.estimatedHours);
  if (data.priority !== undefined) updatePayload.priority = data.priority;
  if (data.deadline !== undefined) {
    updatePayload.deadline = data.deadline ? new Date(data.deadline) : null;
  }
  if (data.status !== undefined) updatePayload.status = data.status;
  if (data.dependencies !== undefined) {
    // Remove self-reference if present
    updatePayload.dependencies = Array.isArray(data.dependencies)
      ? data.dependencies.map((d) => d.toString()).filter((dId) => dId !== id)
      : [];
  }

  if (isDBConnected()) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const updated = await Task.findByIdAndUpdate(id, updatePayload, {
          new: true,
          runValidators: true,
        })
          .populate('assignee', 'name role skillLevel availability weeklyCapacity')
          .populate('dependencies', 'title status priority');
        if (updated) return updated;
      }
    } catch (error) {
      console.warn('[taskService] DB update failed:', (error as Error).message);
    }
  }

  const index = inMemoryTasks.findIndex((t) => t._id.toString() === id.toString());
  if (index !== -1) {
    inMemoryTasks[index] = {
      ...inMemoryTasks[index],
      ...updatePayload,
      updatedAt: new Date(),
    };
    return await populateInMemoryTask(inMemoryTasks[index]);
  }

  return null;
};

export const deleteTask = async (id: string): Promise<boolean> => {
  if (isDBConnected()) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const res = await Task.findByIdAndDelete(id);
        if (res) {
          // Remove from other tasks' dependencies
          await Task.updateMany({ dependencies: id }, { $pull: { dependencies: id } });
          return true;
        }
      }
    } catch (error) {
      console.warn('[taskService] DB delete failed:', (error as Error).message);
    }
  }

  const index = inMemoryTasks.findIndex((t) => t._id.toString() === id.toString());
  if (index !== -1) {
    inMemoryTasks.splice(index, 1);
    // Remove from other in-memory dependencies
    inMemoryTasks.forEach((t) => {
      if (Array.isArray(t.dependencies)) {
        t.dependencies = t.dependencies.filter((d: any) => d.toString() !== id.toString());
      }
    });
    return true;
  }

  return false;
};
