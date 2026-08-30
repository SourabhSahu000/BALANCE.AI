import React from 'react';
import { CheckSquare, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Task } from '../../types/task';

interface TaskMetricsProps {
  tasks: Task[];
}

export const TaskMetrics: React.FC<TaskMetricsProps> = ({ tasks }) => {
  const totalTasks = tasks.length;
  const inProgressCount = tasks.filter((t) => t.status === 'In Progress').length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const totalEstHours = tasks.reduce((sum, t) => sum + (t.estimatedHours || 0), 0);
  const criticalCount = tasks.filter((t) => t.priority === 'Critical' && t.status !== 'Completed').length;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Metric 1: Total Tasks */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Total Tasks</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">{totalTasks}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Across all projects</p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
          <CheckSquare className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 2: In Progress */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">In Progress</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">{inProgressCount}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Actively being worked</p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#FEF3C7] text-[#D97706] flex items-center justify-center">
          <Clock className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 3: Completed */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">Completed</p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">{completedCount}</p>
          <p className="text-xs text-[#64748B] mt-0.5">
            {totalTasks > 0 ? `${Math.round((completedCount / totalTasks) * 100)}% completion rate` : 'No tasks recorded'}
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center">
          <CheckCircle2 className="w-5 h-5" />
        </div>
      </div>

      {/* Metric 4: Total Estimated Hours / Critical Attention */}
      <div className="bg-white rounded-xl border border-[#E2E8F0] p-5 shadow-xs flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {criticalCount > 0 ? 'Critical Backlog' : 'Total Workload'}
          </p>
          <p className="text-2xl font-bold text-[#0F172A] mt-1">
            {criticalCount > 0 ? `${criticalCount} urgent` : `${totalEstHours} hrs`}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            {criticalCount > 0 ? 'Requires priority attention' : 'Combined effort estimate'}
          </p>
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center ${
            criticalCount > 0
              ? 'bg-[#FEF2F2] text-[#DC2626]'
              : 'bg-[#F1F5F9] text-[#475569]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
