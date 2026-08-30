import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { Task } from '../../types/task';

interface TaskDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  task: Task | null;
}

export const TaskDeleteModal: React.FC<TaskDeleteModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  task,
}) => {
  const [deleting, setDeleting] = useState(false);

  if (!isOpen || !task) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-xl border border-[#E2E8F0] shadow-xl max-w-md w-full overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E8F0]">
          <div className="flex items-center space-x-2 text-[#DC2626]">
            <AlertTriangle className="w-5 h-5" />
            <h3 className="text-base font-bold text-[#0F172A]">Delete Task</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-3">
          <p className="text-sm text-[#0F172A]">
            Are you sure you want to delete <span className="font-semibold text-[#0F172A]">"{task.title}"</span> from{' '}
            <span className="font-medium text-[#475569]">{task.project}</span>?
          </p>
          <p className="text-xs text-[#64748B] leading-relaxed">
            This will remove this task ({task.estimatedHours} hrs estimate) and unbind it from any dependent tasks in the system.
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-3 px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-lg border border-[#E2E8F0] text-[#64748B] hover:bg-white transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={deleting}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#DC2626] text-white hover:bg-[#B91C1C] transition-colors disabled:opacity-50"
          >
            {deleting ? 'Deleting...' : 'Delete Task'}
          </button>
        </div>
      </div>
    </div>
  );
};
