import { Request, Response } from 'express';
import * as teamService from '../services/teamService.js';

export const getTeamMembers = async (_req: Request, res: Response): Promise<void> => {
  try {
    const team = await teamService.getAllTeamMembers();
    res.status(200).json({
      success: true,
      count: team.length,
      data: team,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve team members',
      error: (error as Error).message,
    });
  }
};

export const getTeamMemberById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const member = await teamService.getTeamMemberById(id);
    if (!member) {
      res.status(404).json({
        success: false,
        message: `Team member with ID ${id} not found`,
      });
      return;
    }
    res.status(200).json({
      success: true,
      data: member,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve team member',
      error: (error as Error).message,
    });
  }
};

export const createTeamMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, role, skills, skillLevel, weeklyCapacity, availability } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Name is required',
      });
      return;
    }

    if (!role || typeof role !== 'string' || !role.trim()) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Role is required',
      });
      return;
    }

    const capacityNum = Number(weeklyCapacity);
    if (isNaN(capacityNum) || capacityNum <= 0 || capacityNum > 168) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Weekly capacity must be between 1 and 168 hours',
      });
      return;
    }

    const created = await teamService.createTeamMember({
      name,
      role,
      skills,
      skillLevel,
      weeklyCapacity: capacityNum,
      availability: availability !== undefined ? Number(availability) : 100,
    });

    res.status(201).json({
      success: true,
      message: 'Team member created successfully',
      data: created,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create team member',
      error: (error as Error).message,
    });
  }
};

export const updateTeamMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const { name, role, skills, skillLevel, weeklyCapacity, availability } = req.body;

    if (name !== undefined && (!name || typeof name !== 'string' || !name.trim())) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Name cannot be empty',
      });
      return;
    }

    if (role !== undefined && (!role || typeof role !== 'string' || !role.trim())) {
      res.status(400).json({
        success: false,
        message: 'Validation failed: Role cannot be empty',
      });
      return;
    }

    if (weeklyCapacity !== undefined) {
      const capacityNum = Number(weeklyCapacity);
      if (isNaN(capacityNum) || capacityNum <= 0 || capacityNum > 168) {
        res.status(400).json({
          success: false,
          message: 'Validation failed: Weekly capacity must be between 1 and 168 hours',
        });
        return;
      }
    }

    const updated = await teamService.updateTeamMember(id, {
      name,
      role,
      skills,
      skillLevel,
      weeklyCapacity,
      availability,
    });

    if (!updated) {
      res.status(404).json({
        success: false,
        message: `Team member with ID ${id} not found`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Team member updated successfully',
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update team member',
      error: (error as Error).message,
    });
  }
};

export const deleteTeamMember = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const deleted = await teamService.deleteTeamMember(id);

    if (!deleted) {
      res.status(404).json({
        success: false,
        message: `Team member with ID ${id} not found`,
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Team member deleted successfully',
      data: { id },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete team member',
      error: (error as Error).message,
    });
  }
};
