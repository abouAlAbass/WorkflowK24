import React from 'react';
import { Plus, Trash2, Variable } from 'lucide-react';
import type { WorkflowNodeCustomData, SetVariableNodeData, VariableAssignment } from '../../types/workflow';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';

interface SetVariableConfigProps {
  nodeId: string;
  data: WorkflowNodeCustomData;
}

export const SetVariableConfig: React.FC<SetVariableConfigProps> = ({ nodeId, data }) => {
  const { updateNodeData } = useWorkflowStore();

  const setVarData: SetVariableNodeData = data.setVariableData || {
    label: 'Compute Variables',
    assignments: []
  };

  const assignments = setVarData.assignments || [];

  const updateAssignments = (next: VariableAssignment[]) => {
    updateNodeData(nodeId, {
      setVariableData: {
        ...setVarData,
        assignments: next
      }
    });
  };

  const handleAddRow = () => {
    updateAssignments([...assignments, { targetVar: '', expression: '' }]);
  };

  const handleUpdateRow = (index: number, patch: Partial<VariableAssignment>) => {
    const next = assignments.map((row, i) => (i === index ? { ...row, ...patch } : row));
    updateAssignments(next);
  };

  const handleRemoveRow = (index: number) => {
    updateAssignments(assignments.filter((_, i) => i !== index));
  };

  const inputClass =
    'w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 placeholder-[#64748B] dark:placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#9333EA] shadow-2xs transition-all';

  return (
    <div className="space-y-5 text-[#0F172A] dark:text-slate-100">
      <div className="space-y-1.5">
        <label htmlFor="setvar-node-label" className="text-xs font-bold text-[#0F172A] dark:text-slate-200 block">
          Node Label
        </label>
        <input
          id="setvar-node-label"
          type="text"
          value={data.label || ''}
          onChange={(e) => updateNodeData(nodeId, { label: e.target.value })}
          className={inputClass}
          placeholder="e.g. Calculate Total With Tax"
        />
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#0F172A] dark:text-slate-200 flex items-center gap-1.5">
            <Variable className="w-3.5 h-3.5 text-[#9333EA] dark:text-purple-400" />
            <span>Variable Assignments ({assignments.length})</span>
          </span>
          <button
            type="button"
            onClick={handleAddRow}
            className="px-2.5 py-1 rounded-lg bg-[#9333EA] hover:bg-purple-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Add</span>
          </button>
        </div>

        <div className="space-y-2.5">
          {assignments.map((row, idx) => (
            <div
              key={idx}
              className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-purple-200 dark:border-purple-900/60 space-y-2 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`setvar-target-${idx}`} className="text-[11px] font-bold text-[#9333EA] dark:text-purple-300">
                  Target Variable #{idx + 1}
                </label>
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  className="p-1 text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors cursor-pointer"
                  aria-label={`Remove assignment ${idx + 1}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                id={`setvar-target-${idx}`}
                type="text"
                value={row.targetVar}
                onChange={(e) => handleUpdateRow(idx, { targetVar: e.target.value })}
                className={`${inputClass} font-mono`}
                placeholder="totalAmount"
              />
              <label htmlFor={`setvar-expr-${idx}`} className="text-[11px] font-semibold text-[#475569] dark:text-slate-400 block">
                Expression
              </label>
              <input
                id={`setvar-expr-${idx}`}
                type="text"
                value={row.expression}
                onChange={(e) => handleUpdateRow(idx, { expression: e.target.value })}
                className={`${inputClass} font-mono`}
                placeholder="{{vars.subtotal}} * 1.2"
              />
            </div>
          ))}
        </div>

        <div className="p-2.5 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/50 text-[11px] text-[#475569] dark:text-slate-300 space-y-1">
          <p className="font-bold text-[#9333EA] dark:text-purple-300">Safe Deterministic Expressions</p>
          <p className="font-mono text-[10px]">• {'{{vars.amount}} * 1.2 + 50'}</p>
          <p className="font-mono text-[10px]">• {"'INV-' + {{vars.orderId}}"}</p>
          <p className="font-mono text-[10px]">• {'addDays(now(), 3)'}</p>
        </div>
      </div>
    </div>
  );
};
