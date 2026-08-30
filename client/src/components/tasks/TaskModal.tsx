import React, { useState, useEffect } from 'react';
import { X, AlertCircle, Calendar, Clock, GitFork, User, Info } from 'lucide-react';
import type { Task, CreateTaskInput, TaskPriority, TaskStatus } from '../../types/task';
import type { TeamMember } from '../../types/team';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateTaskInput) => Promise<void>;
  taskToEdit?: Task | null;
  teamMembers: TeamMember[];
  existingTasks: Task[];
}

const COMMON_PROJECTS = [
  'Core Platform',
  'Web Application',
  'Quality Assurance',
  'Infrastructure',
  'Security & Compliance',
];

const COMMON_SKILLS = [
  'React',
  'Node.js',
  'TypeScript',
  'MongoDB',
  'Express',
  'API Testing',
  'Tailwind CSS',
  'UI/UX',
  'Architecture',
  'Automation',
  'Performance',
];

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSave,
  taskToEdit,
  teamMembers,
  existingTasks,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [project, setProject] = useState('Core Platform');
  const [assignee, setAssignee] = useState<string>('');
  const [skillsString, setSkillsString] = useState('');
  const [estimatedHours, setEstimatedHours] = useState(8);
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<TaskStatus>('Not Started');
  const [selectedDependencies, setSelectedDependencies] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (taskToEdit) {
      setTitle(taskToEdit.title);
      setDescription(taskToEdit.description || '');
      setProject(taskToEdit.project || 'Core Platform');
      
      const assigneeId =
        typeof taskToEdit.assignee === 'object' && taskToEdit.assignee !== null
          ? (taskToEdit.assignee as TeamMember)._id
          : taskToEdit.assignee || '';
      setAssignee(assigneeId || '');

      setSkillsString(taskToEdit.requiredSkills?.join(', ') || '');
      setEstimatedHours(taskToEdit.estimatedHours || 8);
      setPriority(taskToEdit.priority || 'Medium');
      
      if (taskToEdit.deadline) {
        const d = new Date(taskToEdit.deadline);
        setDeadline(!isNaN(d.getTime()) ? d.toISOString().split('T')[0] : '');
      } else {
        setDeadline('');
      }

      setStatus(taskToEdit.status || 'Not Started');

      const depIds = Array.isArray(taskToEdit.dependencies)
        ? taskToEdit.dependencies.map((d: any) =>
            typeof d === 'object' && d !== null ? d._id : d.toString()
          )
        : [];
      setSelectedDependencies(depIds);
    } else {
      setTitle('');
      setDescription('');
      setProject('Core Platform');
      setAssignee('');
      setSkillsString('');
      setEstimatedHours(8);
      setPriority('Medium');
      // Default deadline: 7 days from now
      const defaultDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0];
      setDeadline(defaultDate);
      setStatus('Not Started');
      setSelectedDependencies([]);
    }
    setError(null);
  }, [taskToEdit, isOpen]);

  if (!isOpen) return null;

  // Filter tasks available for dependencies (exclude self to prevent cycles)
  const availableDependencies = existingTasks.filter(
    (t) => !taskToEdit || t._id !== taskToEdit._id
  );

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

  const toggleDependency = (taskId: string) => {
    setSelectedDependencies((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Task title is required.');
      return;
    }

    if (isNaN(estimatedHours) || estimatedHours < 1 || estimatedHours > 200) {
      setError('Estimated hours must be between 1 and 200.');
      return;
    }

    const parsedSkills = skillsString
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        project: project.trim() || 'Core Platform',
        assignee: assignee || null,
        requiredSkills: parsedSkills,
        estimatedHours: Number(estimatedHours),
        priority,
        deadline: deadline ? new Date(deadline).toISOString() : null,
        status,
        dependencies: selectedDependencies,
      });
      onClose();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl max-w-xl w-full my-8 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div>
            <h3 className="text-lg font-bold text-[#0F172A]">
              {taskToEdit ? 'Edit Task' : 'Create New Task'}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              {taskToEdit
                ? 'Update task specifications, priority, deadline, and dependencies.'
                : 'Define task requirements, effort estimate, and assign team member.'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] flex items-start space-x-2 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Task Title <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement OAuth Authentication Flow"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
              required
            />
          </div>

          {/* Project & Assignee */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Project / Initiative <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                list="project-suggestions"
                value={project}
                onChange={(e) => setProject(e.target.value)}
                placeholder="e.g. Core Platform"
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
                required
              />
              <datalist id="project-suggestions">
                {COMMON_PROJECTS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Assignee
              </label>
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
              >
                <option value="">Unassigned (Open Backlog)</option>
                {teamMembers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role}) — {m.weeklyCapacity} hrs/wk
                  </option>
                ))}
              </select>
              {teamMembers.length === 0 && (
                <p className="text-[11px] text-[#D97706] mt-1 flex items-center space-x-1">
                  <Info className="w-3 h-3 flex-shrink-0" />
                  <span>No team members in roster. Add members on the Team page to assign.</span>
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Description / Requirements
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Outline deliverables, technical context, and acceptance criteria..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
            />
          </div>

          {/* Estimated Hours, Priority, Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Estimate (hrs) <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="number"
                min="1"
                max="200"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
              >
                <option value="Not Started">Not Started</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Deadline */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Target Deadline
            </label>
            <input
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
            />
          </div>

          {/* Required Skills */}
          <div>
            <label className="block text-xs font-semibold text-[#0F172A] mb-1.5">
              Required Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsString}
              onChange={(e) => setSkillsString(e.target.value)}
              placeholder="e.g. React, Node.js, TypeScript"
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#E2E8F0] focus:outline-hidden focus:border-[#2563EB] bg-[#F8FAFC]"
            />
            {/* Suggestion Chips */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="text-[11px] text-[#64748B] self-center mr-1">Suggestions:</span>
              {COMMON_SKILLS.slice(0, 6).map((skill) => (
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

          {/* Dependencies Section */}
          <div>
            <div className="flex items-center space-x-1.5 mb-1.5">
              <GitFork className="w-3.5 h-3.5 text-[#64748B]" />
              <label className="text-xs font-semibold text-[#0F172A]">
                Dependencies (Prerequisite Tasks)
              </label>
            </div>
            {availableDependencies.length === 0 ? (
              <p className="text-xs text-[#94A3B8] italic p-3 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0]">
                No other tasks available to set as dependencies.
              </p>
            ) : (
              <div className="max-h-36 overflow-y-auto p-2 bg-[#F8FAFC] rounded-lg border border-[#E2E8F0] space-y-1.5">
                {availableDependencies.map((dep) => {
                  const isChecked = selectedDependencies.includes(dep._id);
                  return (
                    <label
                      key={dep._id}
                      className={`flex items-center space-x-2.5 p-2 rounded-md text-xs cursor-pointer transition-colors ${
                        isChecked ? 'bg-[#EFF6FF] text-[#1E40AF]' : 'hover:bg-white text-[#334155]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleDependency(dep._id)}
                        className="rounded border-[#CBD5E1] text-[#2563EB] focus:ring-[#2563EB]"
                      />
                      <span className="font-medium truncate flex-1">{dep.title}</span>
                      <span className="text-[10px] text-[#64748B] px-1.5 py-0.5 bg-white rounded border border-[#E2E8F0]">
                        {dep.status}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Actions */}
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
              {submitting ? 'Saving...' : taskToEdit ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
