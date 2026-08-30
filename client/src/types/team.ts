export type SkillLevel = 'Junior' | 'Mid' | 'Senior' | 'Lead';

export interface TeamMember {
  _id: string;
  name: string;
  role: string;
  skills: string[];
  skillLevel: SkillLevel;
  weeklyCapacity: number;
  availability: number;
  currentWorkload: number;
  utilization: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateTeamMemberInput {
  name: string;
  role: string;
  skills: string[];
  skillLevel: SkillLevel;
  weeklyCapacity: number;
  availability: number;
}

export interface UpdateTeamMemberInput {
  name?: string;
  role?: string;
  skills?: string[];
  skillLevel?: SkillLevel;
  weeklyCapacity?: number;
  availability?: number;
}
