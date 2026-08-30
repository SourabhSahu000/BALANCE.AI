import React, { useState, useEffect } from 'react';
import { X, AlertCircle } from 'lucide-react';
import type { TeamMember, CreateTeamMemberInput, SkillLevel } from '../../types/team';

interface TeamMemberModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateTeamMemberInput) => Promise<void>;
  memberToEdit?: TeamMember | null;
}

const COMMON_SKILLS = [
  'React',
  'Node.js',
  'TypeScript',
  'MongoDB',
  'Express',
  'API Testing',
  'Tailwind CSS',
  'UI/UX',
  'Docker',
  'Architecture',
  'Automation',
  'Performance',
];

export const TeamMemberModal: React.FC<TeamMemberModalProps> = ({
  isOpen,
  onClose,
  onSave,
  memberToEdit,
}) => {
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Mid');
  const [skillsString, setSkillsString] = useState('');
  const [weeklyCapacity, setWeeklyCapacity] = useState(40);
  const [availability, setAvailability] = useState(100);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (memberToEdit) {
      setName(memberToEdit.name);
      setRole(memberToEdit.role);
      setSkillLevel(memberToEdit.skillLevel || 'Mid');
      setSkillsString(memberToEdit.skills?.join(', ') || '');
      setWeeklyCapacity(memberToEdit.weeklyCapacity || 40);
      setAvailability(memberToEdit.availability !== undefined ? memberToEdit.availability : 100);
    } else {
      setName('');
      setRole('');
      setSkillLevel('Mid');
      setSkillsString('');
      setWeeklyCapacity(40);
      setAvailability(100);
    }
    setError(null);
  }, [memberToEdit, isOpen]);

  if (!isOpen) return null;

  const handleAddSkillBadge = (skill: string) => {
    const currentSkills = skillsString
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!currentSkills.includes(skill)) {
      const updated = [...currentSkills, skill].join(', ');
      setSkillsString(updated);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Employee name is required.');
      return;
    }

    if (!role.trim()) {
      setError('Role title is required.');
      return;
    }

    if (isNaN(weeklyCapacity) || weeklyCapacity < 1 || weeklyCapacity > 168) {
      setError('Weekly capacity must be between 1 and 168 hours.');
      return;
    }

    if (isNaN(availability) || availability < 0 || availability > 100) {
      setError('Availability percentage must be between 0% and 100%.');
      return;
    }

    const parsedSkills = skillsString
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await onSave({
        name: name.trim(),
        role: role.trim(),
        skillLevel,
        skills: parsedSkills,
        weeklyCapacity: Number(weeklyCapacity),
        availability: Number(availability),
      });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h3 className="text-lg font-bold text-[#0F172A]">
              {memberToEdit ? 'Edit Team Member' : 'Add Team Member'}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {memberToEdit
                ? 'Update member profile, capacity, and skills.'
                : 'Register a new team member into the resource pool.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] flex items-start space-x-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Name & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Full Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Verma"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] bg-[#F8FAFC]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Role / Title <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Backend Developer"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] bg-[#F8FAFC]"
                required
              />
            </div>
          </div>

          {/* Skill Level & Capacity & Availability */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Skill Level
              </label>
              <select
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
              >
                <option value="Junior">Junior</option>
                <option value="Mid">Mid-Level</option>
                <option value="Senior">Senior</option>
                <option value="Lead">Lead</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Weekly Capacity (hrs) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="168"
                value={weeklyCapacity}
                onChange={(e) => setWeeklyCapacity(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Availability (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={availability}
                onChange={(e) => setAvailability(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
              />
            </div>
          </div>

          {/* Skills Input */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsString}
              onChange={(e) => setSkillsString(e.target.value)}
              placeholder="e.g. Node.js, MongoDB, API Testing, TypeScript"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
            />
            {/* Quick Suggestion Chips */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="text-[11px] text-[#64748B] self-center mr-1">Suggestions:</span>
              {COMMON_SKILLS.slice(0, 7).map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => handleAddSkillBadge(skill)}
                  className="px-2 py-0.5 rounded text-[11px] bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0] transition-colors"
                >
                  +{skill}
                </button>
              ))}
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors disabled:opacity-50"
            >
              {submitting ? 'Saving...' : memberToEdit ? 'Save Changes' : 'Add Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
