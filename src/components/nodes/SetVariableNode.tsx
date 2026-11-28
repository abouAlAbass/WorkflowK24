import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { Variable } from 'lucide-react';
import type { WorkflowNodeCustomData } from '../../types/workflow';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';

export const SetVariableNode: React.FC<NodeProps> = memo(({ id, data, selected }) => {
  const customData = data as unknown as WorkflowNodeCustomData;
  const setVarData = customData.setVariableData;
  const assignments = setVarData?.assignments || [];
  const activeSimNodeId = useWorkflowStore(s => s.activeSimNodeId);
  const isSimActive = activeSimNodeId === id;

  return (
    <div
      className={`relative min-w-[280px] max-w-[320px] rounded-2xl bg-white dark:bg-slate-900 border-2 border-[#9333EA] transition-all duration-200 shadow-lg shadow-purple-950/5 text-[#0F172A] dark:text-slate-100 ${
        isSimActive
          ? 'ring-4 ring-purple-400 scale-105 shadow-purple-200'
          : selected
            ? 'ring-4 ring-purple-500/30 shadow-purple-100 dark:shadow-purple-950'
            : 'hover:shadow-xl hover:border-purple-600'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="target-in"
        className="!w-3.5 !h-3.5 !bg-[#9333EA] !border-2 !border-white hover:!bg-purple-700 !-left-2 transition-transform hover:scale-125 shadow-sm"
        title="Connect inbound workflow step"
        aria-label="Inbound target handle"
      />

      <div className="flex items-center justify-between p-3.5 border-b border-purple-100 dark:border-purple-900/60 bg-[#FAF5FF] dark:bg-slate-800/80 rounded-t-[14px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-white dark:bg-slate-900 text-[#9333EA] dark:text-purple-400 border border-purple-200 dark:border-purple-800 shadow-sm shrink-0">
            <Variable className="w-5 h-5 text-[#9333EA] dark:text-purple-400" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-extrabold tracking-wider text-[#9333EA] dark:text-purple-400 uppercase">
              Set Variable
            </span>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-slate-100 truncate max-w-[175px]">
              {customData.label || setVarData?.label || 'Compute Variables'}
            </h3>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 shrink-0">
          {assignments.length} var{assignments.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="p-3.5 space-y-1.5 text-xs">
        {assignments.length === 0 ? (
          <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-[#475569] dark:text-slate-400 italic text-center">
            No assignments configured
          </div>
        ) : (
          assignments.slice(0, 3).map((item, idx) => (
            <div
              key={`${item.targetVar}-${idx}`}
              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-purple-50/50 dark:bg-slate-800/60 border border-purple-100 dark:border-purple-900 font-mono text-[11px]"
            >
              <span className="font-bold text-[#9333EA] dark:text-purple-300 truncate max-w-[100px]" title={item.targetVar}>
                {item.targetVar}
              </span>
              <span className="text-slate-400">=</span>
              <span className="text-[#0F172A] dark:text-slate-100 truncate flex-1 text-end" title={item.expression}>
                {item.expression}
              </span>
            </div>
          ))
        )}
        {assignments.length > 3 && (
          <p className="text-[10px] text-center text-[#475569] dark:text-slate-400 font-semibold">
            +{assignments.length - 3} more assignment(s)
          </p>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="setVariable-out"
        className="!w-3.5 !h-3.5 !bg-[#9333EA] !border-2 !border-white hover:!bg-purple-700 !-right-2 transition-transform hover:scale-125 cursor-pointer shadow-sm"
        title="Connect downstream step"
        aria-label="Set Variable outbound connection handle"
      />
    </div>
  );
});

SetVariableNode.displayName = 'SetVariableNode';
