import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps } from '@xyflow/react';
import { Timer, CalendarClock } from 'lucide-react';
import type { WorkflowNodeCustomData } from '../../types/workflow';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';

function formatDelay(seconds?: number): string {
  if (typeof seconds !== 'number' || Number.isNaN(seconds) || seconds < 0) {
    return 'Not configured';
  }
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) {
    const mins = Math.floor(seconds / 60);
    const rem = seconds % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  }
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

export const TimerNode: React.FC<NodeProps> = memo(({ id, data, selected }) => {
  const customData = data as unknown as WorkflowNodeCustomData;
  const timer = customData.timerData;
  const activeSimNodeId = useWorkflowStore(s => s.activeSimNodeId);
  const isSimActive = activeSimNodeId === id;

  const isUntil = timer?.mode === 'until' || (!!timer?.untilIso && timer?.mode !== 'delay');

  return (
    <div
      className={`relative min-w-[270px] max-w-[310px] rounded-2xl bg-white dark:bg-slate-900 border-2 border-[#EA580C] transition-all duration-200 shadow-lg shadow-orange-950/5 text-[#0F172A] dark:text-slate-100 ${
        isSimActive
          ? 'ring-4 ring-orange-400 scale-105 shadow-orange-200'
          : selected
            ? 'ring-4 ring-orange-500/30 shadow-orange-100 dark:shadow-orange-950'
            : 'hover:shadow-xl hover:border-orange-600'
      }`}
    >
      <Handle
        type="target"
        position={Position.Left}
        id="target-in"
        className="!w-3.5 !h-3.5 !bg-[#EA580C] !border-2 !border-white hover:!bg-orange-700 !-left-2 transition-transform hover:scale-125 shadow-sm"
        title="Connect inbound workflow step"
        aria-label="Inbound target handle"
      />

      <div className="flex items-center justify-between p-3.5 border-b border-orange-100 dark:border-orange-900/60 bg-[#FFF7ED] dark:bg-slate-800/80 rounded-t-[14px]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-white dark:bg-slate-900 text-[#EA580C] dark:text-orange-400 border border-orange-200 dark:border-orange-800 shadow-sm shrink-0">
            {isUntil ? (
              <CalendarClock className="w-5 h-5 text-[#EA580C] dark:text-orange-400" />
            ) : (
              <Timer className="w-5 h-5 text-[#EA580C] dark:text-orange-400" />
            )}
          </div>
          <div className="min-w-0">
            <span className="text-xs font-extrabold tracking-wider text-[#EA580C] dark:text-orange-400 uppercase">
              Timer / Wait
            </span>
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-slate-100 truncate max-w-[175px]">
              {customData.label || timer?.label || 'Wait Timer'}
            </h3>
          </div>
        </div>
        <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-extrabold bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300 shrink-0 uppercase">
          {isUntil ? 'Until' : 'Delay'}
        </span>
      </div>

      <div className="p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between p-2 rounded-xl bg-orange-50/50 dark:bg-slate-800/60 border border-orange-100 dark:border-orange-900">
          <span className="text-[#475569] dark:text-slate-300 font-medium">
            {isUntil ? 'Target Date:' : 'Duration:'}
          </span>
          <span
            className="font-mono font-bold text-[#0F172A] dark:text-slate-100 truncate max-w-[160px]"
            title={isUntil ? timer?.untilIso : formatDelay(timer?.delaySeconds)}
          >
            {isUntil ? (timer?.untilIso || '(not set)') : formatDelay(timer?.delaySeconds ?? 60)}
          </span>
        </div>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        id="timer-out"
        className="!w-3.5 !h-3.5 !bg-[#EA580C] !border-2 !border-white hover:!bg-orange-700 !-right-2 transition-transform hover:scale-125 cursor-pointer shadow-sm"
        title="Connect downstream step"
        aria-label="Timer outbound connection handle"
      />
    </div>
  );
});

TimerNode.displayName = 'TimerNode';
