import React, { useState, useEffect, useCallback } from 'react';
import { RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { Task, CreateTaskInput } from '../types/task';
import type { TeamMember } from '../types/team';
import type { TaskRiskAssessment } from '../types/risk';
import { taskApi } from '../services/taskApi';
import { teamApi } from '../services/teamApi';
import { riskApi } from '../services/riskApi';
import { TaskMetrics } from '../components/tasks/TaskMetrics';
import { TaskList } from '../components/tasks/TaskList';
import { TaskModal } from '../components/tasks/TaskModal';
import { TaskDeleteModal } from '../components/tasks/TaskDeleteModal';

export const TasksPage: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [taskRisks, setTaskRisks] = useState<TaskRiskAssessment[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksData, membersData, risksData] = await Promise.all([
        taskApi.getAll(),
        teamApi.getAll().catch(() => []),
        riskApi.getTaskRisks().catch(() => []),
      ]);
      setTasks(tasksData);
      setTeamMembers(membersData);
      setTaskRisks(risksData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const handleOpenAddModal = () => {
    setTaskToEdit(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setTaskToEdit(task);
    setIsModalOpen(true);
  };

  const handleOpenDeleteModal = (task: Task) => {
    setTaskToDelete(task);
  };

  const handleSaveTask = async (data: CreateTaskInput) => {
    if (taskToEdit) {
      await taskApi.update(taskToEdit._id, data);
      showNotification('success', `Updated task "${data.title}" successfully.`);
    } else {
      await taskApi.create(data);
      showNotification('success', `Created task "${data.title}".`);
    }
    await fetchData();
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    try {
      await taskApi.delete(taskToDelete._id);
      showNotification('success', `Deleted task "${taskToDelete.title}".`);
      await fetchData();
    } catch (err) {
      showNotification('error', (err as Error).message);
    }
  };

  const riskMap = new Map<string, TaskRiskAssessment>();
  taskRisks.forEach((r) => {
    riskMap.set(r.taskId, r);
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#E2E8F0]">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0F172A] tracking-tight">Task Management</h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Track deliverables, estimate effort hours, assign resources, and monitor delivery risk signals.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Toast Notification */}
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
              <p className="font-semibold">Failed to load task registry</p>
              <p className="text-xs text-[#991B1B] mt-0.5">{error}</p>
            </div>
          </div>
          <button
            onClick={fetchData}
            className="px-3 py-1 rounded-lg bg-white border border-[#FCA5A5] text-xs font-semibold text-[#DC2626] hover:bg-[#FEF2F2]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Task Metrics Summary */}
      <TaskMetrics tasks={tasks} />

      {/* Tasks Table / Card List */}
      {loading && tasks.length === 0 ? (
        <div className="bg-white rounded-xl border border-[#E2E8F0] p-12 text-center text-[#64748B] text-sm shadow-xs flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#2563EB]" />
          <p>Loading project tasks and risk calculations...</p>
        </div>
      ) : (
        <TaskList
          tasks={tasks}
          riskMap={riskMap}
          onAddClick={handleOpenAddModal}
          onEditClick={handleOpenEditModal}
          onDeleteClick={handleOpenDeleteModal}
        />
      )}

      {/* Add / Edit Task Modal */}
      <TaskModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveTask}
        taskToEdit={taskToEdit}
        teamMembers={teamMembers}
        existingTasks={tasks}
      />

      {/* Delete Confirmation Modal */}
      <TaskDeleteModal
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
        task={taskToDelete}
      />
    </div>
  );
};
