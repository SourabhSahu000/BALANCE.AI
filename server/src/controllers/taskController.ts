import { Request, Response } from 'express';
import * as taskService from '../services/taskService.js';

const VALID_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const VALID_STATUSES = ['Not Started', 'In Progress', 'Completed'];

export const getTasks = async (_req: Request, res: Response): Promise<void> => {
  try {
    const tasks = await taskService.getAllTasks();
    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve tasks',
      error: (error as Error).message,
    });
  }
};

export const getTaskById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const task = await taskService.getTaskById(id);
    if (!task) {
      res.status(404).json({
        success: false,
        message: `Task with ID ${id} not found`,
      });
      return;
    }
    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve task',
      error: (error as Error).message,
    });
  }
};

export const createTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      title,
      description,
      project,
      assignee,
      requiredSkills,
      estimatedHours,
      priority,
      deadline,
      status,
      dependencies,
    } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Task title is required',
      });
      return;
    }

    const hoursNum = Number(estimatedHours);
    if (isNaN(hoursNum) || hoursNum <= 0 || hoursNum > 200) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Estimated hours must be between 1 and 200',
      });
      return;
    }

    if (priority && !VALID_PRIORITIES.includes(priority)) {
      res.status(400).json({
        success: false,
        message: `Validation failed: Priority must be one of ${VALID_PRIORITIES.join(', ')}`,
      });
      return;
    }

    if (status && !VALID_STATUSES.includes(status)) {
      res.status(400).json({
        success: false,
        message: `Validation failed: Status must be one of ${VALID_STATUSES.join(', ')}`,
      });
      return;
    }

    const created = await taskService.createTask({
      title,
      description,
      project: project || 'Core Platform',
      assignee,
      requiredSkills,
      estimatedHours: hoursNum,
      priority: priority || 'Medium',
      deadline,
      status: status || 'Not Started',
      dependencies,
    });

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: created,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create task',
      error: (error as Error).message,
    });
  }
};

export const updateTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const {
      title,
      description,
      project,
      assignee,
      requiredSkills,
      estimatedHours,
      priority,
      deadline,
      status,
      dependencies,
    } = req.body;

    if (title !== undefined && (!title || typeof title !== 'string' || !title.trim())) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Task title cannot be empty',
      });
      return;
    }

    if (estimatedHours !== undefined) {
      const hoursNum = Number(estimatedHours);
      if (isNaN(hoursNum) || hoursNum <= 0 || hoursNum > 200) {
        res.status(400).json({
          success: false,
          message: 'Validation failed: Estimated hours must be between 1 and 200',
        });
        return;
      }
    }

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
      res.status(400).json({
        success: false,
        message: `Validation failed: Priority must be one of ${VALID_PRIORITIES.join(', ')}`,
      });
      return;
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      res.status(400).json({
        success: false,
        message: `Validation failed: Status must be one of ${VALID_STATUSES.join(', ')}`,
      });
      return;
    }

    // Prevent setting self as dependency
    let safeDependencies = dependencies;
    if (Array.isArray(dependencies)) {
      safeDependencies = dependencies.filter((d: any) => d.toString() !== id);
    }

    const updated = await taskService.updateTask(id, {
      title,
      description,
      project,
      assignee,
      requiredSkills,
      estimatedHours,
      priority,
      deadline,
      status,
      dependencies: safeDependencies,
    });

    if (!updated) {
      res.status(404).json({
        success: false,
        message: `Task with ID ${id} not found`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update task',
      error: (error as Error).message,
    });
  }
};

export const deleteTask = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const deleted = await taskService.deleteTask(id);

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: `Task with ID ${id} not found`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
      data: { id },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete task',
      error: (error as Error).message,
    });
  }
};
