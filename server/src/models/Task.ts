import mongoose, { Document, Schema } from 'mongoose';

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type TaskStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface ITask extends Document {
  title: string;
  description: string;
  project: string;
  assignee: mongoose.Types.ObjectId | null;
  requiredSkills: string[];
  estimatedHours: number;
  priority: TaskPriority;
  deadline: Date | null;
  status: TaskStatus;
  dependencies: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const TaskSchema: Schema = new Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    project: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      default: 'Core Platform',
    },
    assignee: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
    requiredSkills: {
      type: [String],
      default: [],
    },
    estimatedHours: {
      type: Number,
      required: [true, 'Estimated hours is required'],
      min: [1, 'Estimated hours must be at least 1 hour'],
      max: [200, 'Estimated hours cannot exceed 200 hours'],
      default: 8,
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    deadline: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Completed'],
      default: 'Not Started',
    },
    dependencies: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Task',
      },
    ],
  },
  {
    timestamps: true,
  }
);

export const Task = mongoose.model<ITask>('Task', TaskSchema);
