import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { TeamMember, CreateTeamMemberInput } from '../types/team';
import type { TeamWorkloadSummary, EmployeeWorkload } from '../types/workload';
import { teamApi } from '../services/teamApi';
import { workloadApi } from '../services/workloadApi';
import { TeamMetrics } from '../components/team/TeamMetrics';
import { TeamList } from '../components/team/TeamList';
import { TeamMemberModal } from '../components/team/TeamMemberModal';
import { DeleteConfirmModal } from '../components/team/DeleteConfirmModal';

export const TeamPage: React.FC = () => {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [workload, setWorkload] = useState<TeamWorkloadSummary | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<TeamMember | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<TeamMember | null>(null);

  const fetchTeamData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [membersData, workloadData] = await Promise.all([
        teamApi.getAll(),
        workloadApi.getTeamWorkload().catch(() => null),
      ]);
      setMembers(membersData);
      setWorkload(workloadData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeamData();
  }, [fetchTeamData]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setMemberToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (member: TeamMember) => {
    setMemberToEdit(member);
    setIsModalOpen(true);
  };

  const handleOpenDeleteModal = (member: TeamMember) => {
    setMemberToDelete(member);
  };

  const handleSaveMember = async (data: CreateTeamMemberInput) => {
    if (memberToEdit) {
      await teamApi.update(memberToEdit._id, data);
      showNotification('success', `Updated ${data.name} successfully.`);
    } else {
      await teamApi.create(data);
      showNotification('success', `Added ${data.name} to team roster.`);
    }
    await fetchTeamData();
  };

  const handleConfirmDelete = async () => {
    if (!memberToDelete) return;
    try {
      await teamApi.delete(memberToDelete._id);
      showNotification('success', `Removed ${memberToDelete.name} from team.`);
      await fetchTeamData();
    } catch (err) {
      showNotification('error', (err as Error).message);
    }
  };

  const workloadMap = new Map<string, EmployeeWorkload>();
  if (workload && workload.members) {
    workload.members.forEach((m) => {
      workloadMap.set(m._id, m);
    });
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#E2E8F0]">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">Team Management</h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Configure team members, skills, availability, and weekly capacity with live workload tracking.
          </p>
        </div>

        <button
          onClick={fetchTeamData}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Floating / Inline Toast Notification */}
      {notification && (
        <div
          className={`p-3.5 rounded-lg border flex items-center space-x-2 text-xs animate-in fade-in slide-in-from-top-2 duration-200 ${
            notification.type === 'success'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#16A34A]'
              : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#DC2626]'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span className="font-medium">{notification.message}</span>
        </div>
      )}

      {/* Error Banner with Retry */}
      {error && (
        <div className="p-4 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#DC2626] flex items-start justify-between text-xs sm:text-sm">
          <div className="flex items-start space-x-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Failed to load team data</p>
              <p className="text-xs text-[#991B1B] mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchTeamData}
            className="px-3 py-1 rounded-lg bg-white border border-[#FCA5A5] text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Team Metrics Summary */}
      <TeamMetrics members={members} workload={workload} />

      {/* Team Table / Card List */}
      {loading && members.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-12 text-center text-[#64748B] text-sm shadow-xs flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#2563EB]" />
          <p>Loading team members and capacity data...</p>
        </div>
      ) : (
        <TeamList
          members={members}
          workloadMap={workloadMap}
          onAddClick={handleOpenAddModal}
          onEditClick={handleOpenEditModal}
          onDeleteClick={handleOpenDeleteModal}
        />
      )}

      {/* Add / Edit Modal */}
      <TeamMemberModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveMember}
        memberToEdit={memberToEdit}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(memberToDelete)}
        onClose={() => setMemberToDelete(null)}
        onConfirm={handleConfirmDelete}
        member={memberToDelete}
      />
    </div>
  );
};
