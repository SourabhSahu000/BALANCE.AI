import React from 'react';
import { Users, Clock, AlertTriangle, Activity } from 'lucide-react';
import type { TeamMember } from '../../types/team';
import type { TeamWorkloadSummary } from '../../types/workload';

interface TeamMetricsProps {
  members: TeamMember[];
  workload?: TeamWorkloadSummary | null;
}

export const TeamMetrics: React.FC<TeamMetricsProps> = ({ members, workload }) => {
  const totalMembers = members.length;
  const totalCapacity = members.reduce((sum, m) => sum + (m.weeklyCapacity || 0), 0);
  const totalAssignedWorkload = workload
    ? workload.totalAssignedWorkload
    : 0;
  const overallUtilization = workload
    ? workload.overallUtilization
    : 0;
  const overloadedCount = workload ? workload.overloadedCount : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Metric 1: Total Members */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Members</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">{totalMembers}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Active resource pool</p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
          <Users className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 2: Gross Weekly Capacity */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Gross Capacity</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">
            {totalCapacity} <span className="text-sm font-normal text-[#64748B]">hrs/wk</span>
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            {workload ? `${workload.totalEffectiveCapacity}h effective bandwidth` : 'Standard weekly capacity'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center">
          <Clock className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 3: Active Workload & Utilization */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Assigned Workload</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">
            {totalAssignedWorkload} <span className="text-sm font-normal text-[#64748B]">hrs</span>
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">{overallUtilization}% team utilization</p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
          <Activity className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 4: Workload Health / Overloaded Members */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {overloadedCount > 0 ? 'Overloaded' : 'Workload Health'}
          </p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">
            {overloadedCount > 0 ? `${overloadedCount} members` : 'Balanced'}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            {overloadedCount > 0 ? 'Capacity rebalance needed' : 'All members within threshold'}
          </p>
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            overloadedCount > 0 ? 'bg-[#FEF2F2] text-[#DC2626]' : 'bg-[#F0FDF4] text-[#16A34A]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
