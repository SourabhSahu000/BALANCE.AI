import mongoose, { Document, Schema } from 'mongoose';

export interface IEmployee extends Document {
  name: string;
  role: string;
  skills: string[];
  skillLevel: 'Junior' | 'Mid' | 'Senior' | 'Lead';
  weeklyCapacity: number;
  availability: number; // Percentage 0 - 100
  currentWorkload: number; // Assigned hours
  utilization: number; // Calculated utilization %
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeSchema: Schema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Employee name is required'],
      trim: true,
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    skillLevel: {
      type: String,
      enum: ['Junior', 'Mid', 'Senior', 'Lead'],
      default: 'Mid',
    },
    weeklyCapacity: {
      type: Number,
      required: [true, 'Weekly capacity is required'],
      min: [1, 'Capacity must be at least 1 hour/week'],
      max: [168, 'Capacity cannot exceed 168 hours/week'],
      default: 40,
    },
    availability: {
      type: Number,
      min: [0, 'Availability cannot be negative'],
      max: [100, 'Availability cannot exceed 100%'],
      default: 100,
    },
    currentWorkload: {
      type: Number,
      default: 0,
      min: 0,
    },
    utilization: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const Employee = mongoose.model<IEmployee>('Employee', EmployeeSchema);
