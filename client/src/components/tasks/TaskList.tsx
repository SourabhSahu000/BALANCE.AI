import React, { useState } from 'react';
import {
  Search,
  Filter,
  Plus,
  Edit2,
  Trash2,
  FolderGit2,
  Clock,
  Calendar,
  GitFork,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import type { Task, TaskPriority, TaskStatus } from '../../types/task';
import type { TeamMember } from '../../types/team';
import type { TaskRiskAssessment, RiskLevel } from '../../types/risk';

interface TaskListProps {
  tasks: Task[];
  riskMap?: Map<string, TaskRiskAssessment>;
  onAddClick: () => void;
  onEditClick: (task: Task) => void;
  onDeleteClick: (task: Task) => void;
}

const getPriorityBadgeClass = (priority: TaskPriority) => {
  switch (priority) {
    case 'Critical':
      return 'bg-red-50 text-red-700 border-red-200 font-bold';
    case 'High':
      return 'bg-amber-50 text-amber-700 border-amber-200 font-semibold';
    case 'Medium':
      return 'bg-blue-50 text-blue-700 border-blue-200 font-medium';
    case 'Low':
      return 'bg-slate-50 text-slate-700 border-slate-200 font-medium';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
};

const getStatusBadgeClass = (status: TaskStatus) => {
  switch (status) {
    case 'Completed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'In Progress':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Not Started':
      return 'bg-slate-50 text-slate-600 border-slate-200';
    default:
      return 'bg-slate-50 text-slate-600 border-slate-200';
  }
};

const getRiskBadgeClass = (riskLevel?: RiskLevel) => {
  switch (riskLevel) {
    case 'High':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'Medium':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Low':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
};

const getAssigneeName = (assignee: TeamMember | string | null | undefined): string => {
  if (!assignee) return 'Unassigned';
  if (typeof assignee === 'object' && 'name' in assignee) {
    return assignee.name;
  }
  return 'Assigned';
};

const getAssigneeInitials = (name: string): string => {
  if (name === 'Unassigned') return '?';
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

export const TaskList: React.FC<TaskListProps> = ({
  tasks,
  riskMap,
  onAddClick,
  onEditClick,
  onDeleteClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [projectFilter, setProjectFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');

  // Extract unique projects
  const uniqueProjects = Array.from(
    new Set(tasks.map((t) => t.project).filter(Boolean))
  );

  const filteredTasks = tasks.filter((task) => {
    const assigneeName = getAssigneeName(task.assignee);
    const riskAssessment = riskMap?.get(task._id);
    const taskRiskLevel = riskAssessment ? riskAssessment.riskLevel : 'Low';

    const matchesSearch =
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      task.project.toLowerCase().includes(searchQuery.toLowerCase()) ||
      assigneeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.requiredSkills?.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || task.status === statusFilter;
    const matchesPriority = priorityFilter === 'ALL' || task.priority === priorityFilter;
    const matchesProject = projectFilter === 'ALL' || task.project === projectFilter;
    const matchesRisk = riskFilter === 'ALL' || taskRiskLevel === riskFilter;

    return matchesSearch && matchesStatus && matchesPriority && matchesProject && matchesRisk;
  });

  return (
    <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
      {/* Control Bar */}
      <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        {/* Search and Filters */}
        <div className="flex flex-1 flex-wrap items-center gap-2 sm:gap-3">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks, skills, assignee..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] focus:outline-hidden focus:border-[#2563EB]"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center space-x-1 text-xs text-[#64748B]">
            <Filter className="w-3.5 h-3.5" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] focus:outline-hidden"
            >
              <option value="ALL">All Statuses</option>
              <option value="Not Started">Not Started</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center text-xs text-[#64748B]">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] focus:outline-hidden"
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          {/* Risk Level Filter */}
          <div className="flex items-center text-xs text-[#64748B]">
            <select
              value={riskFilter}
              onChange={(e) => setRiskFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] focus:outline-hidden"
            >
              <option value="ALL">All Risk Levels</option>
              <option value="High">High Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="Low">Low Risk</option>
            </select>
          </div>

          {/* Project Filter */}
          {uniqueProjects.length > 0 && (
            <div className="flex items-center text-xs text-[#64748B]">
              <select
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] focus:outline-hidden"
              >
                <option value="ALL">All Projects</option>
                {uniqueProjects.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Create Task CTA */}
        <button
          onClick={onAddClick}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors shadow-xs self-start lg:self-auto flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Task</span>
        </button>
      </div>

      {/* Task List / Table */}
      {filteredTasks.length === 0 ? (
        <div className="py-16 text-center px-4">
          <div className="w-12 h-12 rounded-full bg-[#F1F5F9] text-[#64748B] mx-auto flex items-center justify-center mb-3">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-[#0F172A]">No tasks match criteria</h4>
          <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'ALL' || priorityFilter !== 'ALL' || projectFilter !== 'ALL' || riskFilter !== 'ALL'
              ? 'No tasks found with the applied filters. Try adjusting or clearing filters.'
              : 'No tasks registered yet. Create your first task to start tracking work.'}
          </p>
          {(searchQuery || statusFilter !== 'ALL' || priorityFilter !== 'ALL' || projectFilter !== 'ALL' || riskFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setPriorityFilter('ALL');
                setProjectFilter('ALL');
                setRiskFilter('ALL');
              }}
              className="mt-3 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="py-3 px-5">Task Details</th>
                <th className="py-3 px-5">Risk Level</th>
                <th className="py-3 px-5">Project</th>
                <th className="py-3 px-5">Assignee</th>
                <th className="py-3 px-5">Priority</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5">Estimate</th>
                <th className="py-3 px-5">Deadline</th>
                <th className="py-3 px-5">Dependencies</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filteredTasks.map((task) => {
                const assigneeName = getAssigneeName(task.assignee);
                const isUnassigned = assigneeName === 'Unassigned';
                const depCount = Array.isArray(task.dependencies) ? task.dependencies.length : 0;
                const riskAssessment = riskMap?.get(task._id);

                return (
                  <tr key={task._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                    {/* Task Title & Skills */}
                    <td className="py-4 px-5 max-w-xs">
                      <div>
                        <p className="font-semibold text-xs sm:text-sm text-[#0F172A] leading-tight">
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                            {task.description}
                          </p>
                        )}
                        {task.requiredSkills && task.requiredSkills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {task.requiredSkills.slice(0, 3).map((skill) => (
                              <span
                                key={skill}
                                className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]"
                              >
                                {skill}
                              </span>
                            ))}
                            {task.requiredSkills.length > 3 && (
                              <span className="inline-flex items-center px-1 py-0.5 rounded text-[10px] font-medium bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]">
                                +{task.requiredSkills.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Risk Level Badge */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      {riskAssessment ? (
                        <div className="group relative inline-block">
                          <span
                            className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-bold border cursor-help ${getRiskBadgeClass(
                              riskAssessment.riskLevel
                            )}`}
                          >
                            <ShieldAlert className="w-3 h-3" />
                            <span>{riskAssessment.riskLevel} ({riskAssessment.riskScore})</span>
                          </span>

                          {/* Hover Tooltip / Popover with concrete risk reasons */}
                          <div className="hidden group-hover:block absolute z-50 left-0 bottom-full mb-1.5 w-64 p-2.5 bg-[#0F172A] text-white text-[11px] rounded-lg shadow-xl pointer-events-none animate-in fade-in duration-100">
                            <p className="font-bold text-white mb-1">Risk Factors:</p>
                            <ul className="space-y-1 text-slate-300">
                              {riskAssessment.riskFactors.map((rf, rIdx) => (
                                <li key={rIdx} className="flex items-start space-x-1">
                                  <span className="text-[#38BDF8] mr-1">&bull;</span>
                                  <span>{rf}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">Analyzing...</span>
                      )}
                    </td>

                    {/* Project */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-xs font-medium bg-[#F1F5F9] text-[#334155] border border-[#E2E8F0]">
                        <FolderGit2 className="w-3 h-3 text-[#64748B]" />
                        <span>{task.project}</span>
                      </span>
                    </td>

                    {/* Assignee */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <div
                          className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 border ${
                            isUnassigned
                              ? 'bg-[#F1F5F9] text-[#94A3B8] border-[#E2E8F0]'
                              : 'bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]'
                          }`}
                        >
                          {getAssigneeInitials(assigneeName)}
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            isUnassigned ? 'text-[#94A3B8] italic' : 'text-[#0F172A]'
                          }`}
                        >
                          {assigneeName}
                        </span>
                      </div>
                    </td>

                    {/* Priority */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] border ${getPriorityBadgeClass(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getStatusBadgeClass(
                          task.status
                        )}`}
                      >
                        {task.status === 'Completed' && (
                          <CheckCircle2 className="w-3 h-3 text-[#16A34A]" />
                        )}
                        {task.status === 'In Progress' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706] animate-pulse"></span>
                        )}
                        <span>{task.status}</span>
                      </span>
                    </td>

                    {/* Estimated Hours */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <div className="flex items-center space-x-1 text-xs text-[#0F172A] font-semibold">
                        <Clock className="w-3 h-3 text-[#64748B]" />
                        <span>{task.estimatedHours}</span>
                        <span className="text-[11px] font-normal text-[#64748B]">hrs</span>
                      </div>
                    </td>

                    {/* Deadline */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      {task.deadline ? (
                        <div className="flex items-center space-x-1 text-xs text-[#475569]">
                          <Calendar className="w-3 h-3 text-[#64748B]" />
                          <span>{new Date(task.deadline).toLocaleDateString()}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">None</span>
                      )}
                    </td>

                    {/* Dependencies */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      {depCount > 0 ? (
                        <span
                          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded text-[11px] font-medium bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]"
                          title={
                            Array.isArray(task.dependencies)
                              ? task.dependencies
                                  .map((d: any) => (typeof d === 'object' ? d.title : d))
                                  .join(', ')
                              : ''
                          }
                        >
                          <GitFork className="w-3 h-3 text-[#64748B]" />
                          <span>{depCount} task{depCount > 1 ? 's' : ''}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-[#94A3B8]">0</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          onClick={() => onEditClick(task)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
                          title="Edit task"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteClick(task)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                          title="Delete task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
