import React, { useState } from 'react';
import { Search, Edit2, Trash2, UserPlus, Filter, Shield } from 'lucide-react';
import type { TeamMember, SkillLevel } from '../../types/team';
import type { EmployeeWorkload } from '../../types/workload';

interface TeamListProps {
  members: TeamMember[];
  workloadMap?: Map<string, EmployeeWorkload>;
  onAddClick: () => void;
  onEditClick: (member: TeamMember) => void;
  onDeleteClick: (member: TeamMember) => void;
}

const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

const getSkillLevelBadge = (level: SkillLevel) => {
  switch (level) {
    case 'Lead':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'Senior':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Mid':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Junior':
      return 'bg-slate-50 text-slate-700 border-slate-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
};

const getStatusBadge = (status?: string) => {
  switch (status) {
    case 'Overloaded':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'Optimal':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Available':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    default:
      return 'bg-slate-50 text-slate-700 border-slate-200';
  }
};

export const TeamList: React.FC<TeamListProps> = ({
  members,
  workloadMap,
  onAddClick,
  onEditClick,
  onDeleteClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const filteredMembers = members.filter((member) => {
    const memberWorkload = workloadMap?.get(member._id);
    const matchesSearch =
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.skills?.some((s) => s.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesLevel = levelFilter === 'ALL' || member.skillLevel === levelFilter;
    const matchesStatus =
      statusFilter === 'ALL' || (memberWorkload && memberWorkload.status === statusFilter);

    return matchesSearch && matchesLevel && matchesStatus;
  });

  return (
    <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xs overflow-hidden">
      {/* Control Bar: Search, Filters & Action Button */}
      <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2 sm:gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, role, or skill..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] focus:outline-hidden focus:border-[#2563EB]"
            />
          </div>

          {/* Level Filter Dropdown */}
          <div className="flex items-center space-x-1 text-xs text-[#64748B]">
            <Filter className="w-3.5 h-3.5" />
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] focus:outline-hidden"
            >
              <option value="ALL">All Levels</option>
              <option value="Lead">Lead</option>
              <option value="Senior">Senior</option>
              <option value="Mid">Mid</option>
              <option value="Junior">Junior</option>
            </select>
          </div>

          {/* Workload Status Filter */}
          <div className="flex items-center text-xs text-[#64748B]">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] focus:outline-hidden"
            >
              <option value="ALL">All Workload Statuses</option>
              <option value="Overloaded">Overloaded (&gt;100%)</option>
              <option value="Optimal">Optimal (80-100%)</option>
              <option value="Available">Available (&lt;80%)</option>
            </select>
          </div>
        </div>

        {/* Add Member CTA */}
        <button
          onClick={onAddClick}
          className="inline-flex items-center justify-center space-x-2 px-4 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold hover:bg-[#1D4ED8] transition-colors shadow-xs flex-shrink-0"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Team Member</span>
        </button>
      </div>

      {/* Roster Table / Empty State */}
      {filteredMembers.length === 0 ? (
        <div className="py-16 text-center px-4">
          <div className="w-12 h-12 rounded-full bg-[#F1F5F9] text-[#64748B] mx-auto flex items-center justify-center mb-3">
            <Shield className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-[#0F172A]">No team members found</h4>
          <p className="text-xs text-[#64748B] mt-1 max-w-sm mx-auto">
            {searchQuery || levelFilter !== 'ALL' || statusFilter !== 'ALL'
              ? 'No member matches the selected search filters. Try clearing your filters.'
              : 'Your team roster is currently empty. Add your first team member to start rebalancing workloads.'}
          </p>
          {(searchQuery || levelFilter !== 'ALL' || statusFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setLevelFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="mt-3 text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="py-3 px-5">Member</th>
                <th className="py-3 px-5">Level</th>
                <th className="py-3 px-5">Skills</th>
                <th className="py-3 px-5">Workload / Cap</th>
                <th className="py-3 px-5">Utilization</th>
                <th className="py-3 px-5">Remaining</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filteredMembers.map((member) => {
                const wl = workloadMap?.get(member._id);
                const assignedHours = wl ? wl.assignedWorkload : 0;
                const effectiveCap = wl ? wl.effectiveCapacity : Math.round(member.weeklyCapacity * ((member.availability ?? 100) / 100));
                const utilization = wl ? wl.utilization : 0;
                const remaining = wl ? wl.remainingCapacity : effectiveCap;
                const status = wl ? wl.status : 'Available';

                return (
                  <tr key={member._id} className="hover:bg-[#F8FAFC]/60 transition-colors">
                    {/* Name & Role */}
                    <td className="py-4 px-5">
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs flex items-center justify-center border border-[#DBEAFE] flex-shrink-0">
                          {getInitials(member.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-xs sm:text-sm text-[#0F172A]">{member.name}</p>
                          <p className="text-xs text-[#64748B]">{member.role}</p>
                        </div>
                      </div>
                    </td>

                    {/* Level Badge */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getSkillLevelBadge(
                          member.skillLevel || 'Mid'
                        )}`}
                      >
                        {member.skillLevel || 'Mid'}
                      </span>
                    </td>

                    {/* Skills Pills */}
                    <td className="py-4 px-5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {member.skills && member.skills.length > 0 ? (
                          member.skills.slice(0, 3).map((skill) => (
                            <span
                              key={skill}
                              className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]"
                            >
                              {skill}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-[#94A3B8]">None specified</span>
                        )}
                        {member.skills && member.skills.length > 3 && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-[#F8FAFC] text-[#64748B] border border-[#E2E8F0]">
                            +{member.skills.length - 3}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Workload / Capacity */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span className="text-xs font-semibold text-[#0F172A]">
                        {assignedHours}h
                      </span>
                      <span className="text-xs text-[#64748B] ml-1">
                        / {effectiveCap}h
                      </span>
                    </td>

                    {/* Utilization Bar */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <div className="w-16 bg-[#F1F5F9] rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              utilization > 100
                                ? 'bg-[#DC2626]'
                                : utilization >= 80
                                ? 'bg-[#16A34A]'
                                : 'bg-[#2563EB]'
                            }`}
                            style={{ width: `${Math.min(utilization, 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-xs font-semibold text-[#0F172A]">
                          {utilization}%
                        </span>
                      </div>
                    </td>

                    {/* Remaining Capacity */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          remaining < 0 ? 'text-[#DC2626] font-semibold' : 'text-[#16A34A]'
                        }`}
                      >
                        {remaining > 0 ? `+${remaining}h` : `${remaining}h`}
                      </span>
                    </td>

                    {/* Workload Status */}
                    <td className="py-4 px-5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getStatusBadge(
                          status
                        )}`}
                      >
                        {status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => onEditClick(member)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#2563EB] hover:bg-[#EFF6FF] transition-colors"
                          title="Edit member"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDeleteClick(member)}
                          className="p-1.5 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                          title="Delete member"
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
