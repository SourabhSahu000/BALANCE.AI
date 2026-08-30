import mongoose from 'mongoose';
import { Employee, IEmployee } from '../models/Employee.js';

export interface CreateEmployeeDTO {
  name: string;
  role: string;
  skills?: string[];
  skillLevel?: 'Junior' | 'Mid' | 'Senior' | 'Lead';
  weeklyCapacity: number;
  availability?: number;
}

export interface UpdateEmployeeDTO {
  name?: string;
  role?: string;
  skills?: string[];
  skillLevel?: 'Junior' | 'Mid' | 'Senior' | 'Lead';
  weeklyCapacity?: number;
  availability?: number;
}

// In-Memory fallback store when MongoDB is not connected
let inMemoryEmployees: Array<any> = [
  {
    _id: 'seed-1',
    name: 'Sourabh Sharma',
    role: 'Lead Full-Stack Engineer',
    skills: ['React', 'Node.js', 'TypeScript', 'API Testing', 'Architecture'],
    skillLevel: 'Lead',
    weeklyCapacity: 40,
    availability: 100,
    currentWorkload: 0,
    utilization: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'seed-2',
    name: 'Rahul Verma',
    role: 'Backend Developer',
    skills: ['Node.js', 'MongoDB', 'Express', 'API Testing', 'TypeScript'],
    skillLevel: 'Senior',
    weeklyCapacity: 40,
    availability: 100,
    currentWorkload: 0,
    utilization: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'seed-3',
    name: 'Ankit Patel',
    role: 'Frontend Developer',
    skills: ['React', 'TypeScript', 'Tailwind CSS', 'UI/UX', 'HTML/CSS'],
    skillLevel: 'Mid',
    weeklyCapacity: 40,
    availability: 100,
    currentWorkload: 0,
    utilization: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: 'seed-4',
    name: 'Priya Nair',
    role: 'QA & Automation Engineer',
    skills: ['API Testing', 'Automation', 'Manual Testing', 'Performance'],
    skillLevel: 'Mid',
    weeklyCapacity: 35,
    availability: 90,
    currentWorkload: 0,
    utilization: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const isDBConnected = (): boolean => mongoose.connection.readyState === 1;

export const getAllTeamMembers = async (): Promise<any[]> => {
  if (isDBConnected()) {
    try {
      const count = await Employee.countDocuments();
      if (count === 0) {
        // Seed initial data if DB is empty
        await Employee.insertMany(
          inMemoryEmployees.map(({ _id, ...rest }) => rest)
        );
      }
      return await Employee.find().sort({ createdAt: -1 });
    } catch (error) {
      console.warn('[teamService] DB query failed, falling back to memory store:', (error as Error).message);
    }
  }
  return [...inMemoryEmployees];
};

export const getTeamMemberById = async (id: string): Promise<any | null> => {
  if (isDBConnected()) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const member = await Employee.findById(id);
        if (member) return member;
      }
    } catch (error) {
      console.warn('[teamService] DB findById failed:', (error as Error).message);
    }
  }
  return inMemoryEmployees.find((e) => e._id.toString() === id.toString()) || null;
};

export const createTeamMember = async (data: CreateEmployeeDTO): Promise<any> => {
  const skills = Array.isArray(data.skills)
    ? data.skills.map((s) => s.trim()).filter(Boolean)
    : [];

  const employeeData = {
    name: data.name.trim(),
    role: data.role.trim(),
    skills,
    skillLevel: data.skillLevel || 'Mid',
    weeklyCapacity: Number(data.weeklyCapacity) || 40,
    availability: typeof data.availability === 'number' ? data.availability : 100,
    currentWorkload: 0,
    utilization: 0,
  };

  if (isDBConnected()) {
    try {
      const newEmployee = new Employee(employeeData);
      return await newEmployee.save();
    } catch (error) {
      console.warn('[teamService] DB save failed, falling back to memory store:', (error as Error).message);
    }
  }

  const memoryEntry = {
    _id: 'emp-' + Date.now(),
    ...employeeData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  inMemoryEmployees.unshift(memoryEntry);
  return memoryEntry;
};

export const updateTeamMember = async (id: string, data: UpdateEmployeeDTO): Promise<any | null> => {
  const updatePayload: any = {};
  if (data.name !== undefined) updatePayload.name = data.name.trim();
  if (data.role !== undefined) updatePayload.role = data.role.trim();
  if (data.skills !== undefined) {
    updatePayload.skills = Array.isArray(data.skills)
      ? data.skills.map((s) => s.trim()).filter(Boolean)
      : [];
  }
  if (data.skillLevel !== undefined) updatePayload.skillLevel = data.skillLevel;
  if (data.weeklyCapacity !== undefined) updatePayload.weeklyCapacity = Number(data.weeklyCapacity);
  if (data.availability !== undefined) updatePayload.availability = Number(data.availability);

  if (isDBConnected()) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const updated = await Employee.findByIdAndUpdate(id, updatePayload, {
          new: true,
          runValidators: true,
        });
        if (updated) return updated;
      }
    } catch (error) {
      console.warn('[teamService] DB update failed:', (error as Error).message);
    }
  }

  const index = inMemoryEmployees.findIndex((e) => e._id.toString() === id.toString());
  if (index !== -1) {
    inMemoryEmployees[index] = {
      ...inMemoryEmployees[index],
      ...updatePayload,
      updatedAt: new Date(),
    };
    return inMemoryEmployees[index];
  }

  return null;
};

export const deleteTeamMember = async (id: string): Promise<boolean> => {
  if (isDBConnected()) {
    try {
      if (mongoose.Types.ObjectId.isValid(id)) {
        const res = await Employee.findByIdAndDelete(id);
        if (res) return true;
      }
    } catch (error) {
      console.warn('[teamService] DB delete failed:', (error as Error).message);
    }
  }

  const index = inMemoryEmployees.findIndex((e) => e._id.toString() === id.toString());
  if (index !== -1) {
    inMemoryEmployees.splice(index, 1);
    return true;
  }

  return false;
};
