import React from 'react';
import { Timer, CalendarClock } from 'lucide-react';
import type { WorkflowNodeCustomData, TimerNodeData } from '../../types/workflow';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';

interface TimerConfigProps {
  nodeId: string;
  data: WorkflowNodeCustomData;
}

const DELAY_PRESETS: Array<{ label: string; seconds: number }> = [
  { label: '10s', seconds: 10 },
  { label: '1m', seconds: 60 },
  { label: '15m', seconds: 900 },
  { label: '1h', seconds: 3600 },
  { label: '24h', seconds: 86400 }
];

export const TimerConfig: React.FC<TimerConfigProps> = ({ nodeId, data }) => {
  const { updateNodeData } = useWorkflowStore();

  const timer: TimerNodeData = data.timerData || {
    label: 'Wait Timer',
    mode: 'delay',
    delaySeconds: 60
  };

  const updateTimer = (patch: Partial<TimerNodeData>) => {
    updateNodeData(nodeId, {
      timerData: {
        ...timer,
        ...patch
      }
    });
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 placeholder-[#64748B] dark:placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#EA580C] shadow-2xs transition-all';

  return (
    <div className="space-y-5 text-[#0F172A] dark:text-slate-100">
      <div className="space-y-1.5">
        <label htmlFor="timer-node-label" className="text-xs font-bold text-[#0F172A] dark:text-slate-200 block">
          Timer Node Label
        </label>
        <input
          id="timer-node-label"
          type="text"
          value={data.label || ''}
          onChange={(e) => updateNodeData(nodeId, { label: e.target.value })}
          className={inputClass}
          placeholder="e.g. Wait 24 hours before reminder"
        />
      </div>

      <div className="space-y-2">
        <span className="text-xs font-bold text-[#0F172A] dark:text-slate-200 block">
          Wait Mode
        </span>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => updateTimer({ mode: 'delay', untilIso: undefined, delaySeconds: timer.delaySeconds ?? 60 })}
            className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              timer.mode !== 'until'
                ? 'bg-orange-50 dark:bg-orange-950/50 border-[#EA580C] text-[#EA580C] dark:text-orange-300 shadow-xs'
                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-[#475569] dark:text-slate-300'
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            <span>Duration</span>
          </button>
          <button
            type="button"
            onClick={() => updateTimer({ mode: 'until', delaySeconds: undefined, untilIso: timer.untilIso || '' })}
            className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              timer.mode === 'until'
                ? 'bg-orange-50 dark:bg-orange-950/50 border-[#EA580C] text-[#EA580C] dark:text-orange-300 shadow-xs'
                : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-[#475569] dark:text-slate-300'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Target Date</span>
          </button>
        </div>
      </div>

      {timer.mode !== 'until' ? (
        <div className="space-y-3 p-3 rounded-2xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/40 dark:bg-orange-950/20">
          <div className="space-y-1.5">
            <label htmlFor="timer-delay-seconds" className="text-xs font-bold text-[#0F172A] dark:text-slate-200 block">
              Delay (seconds)
            </label>
            <input
              id="timer-delay-seconds"
              type="number"
              min={0}
              value={timer.delaySeconds ?? 60}
              onChange={(e) => updateTimer({ delaySeconds: Math.max(0, Number(e.target.value) || 0) })}
              className={`${inputClass} font-mono`}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DELAY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => updateTimer({ delaySeconds: preset.seconds })}
                className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-white dark:bg-slate-800 border border-orange-200 dark:border-orange-800 text-[#EA580C] dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-950/60 transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 p-3 rounded-2xl border border-orange-200 dark:border-orange-900/60 bg-orange-50/40 dark:bg-orange-950/20">
          <label htmlFor="timer-until-iso" className="text-xs font-bold text-[#0F172A] dark:text-slate-200 block">
            Target UTC Date / ISO-8601 (or template)
          </label>
          <input
            id="timer-until-iso"
            type="text"
            value={timer.untilIso || ''}
            onChange={(e) => updateTimer({ untilIso: e.target.value })}
            className={`${inputClass} font-mono`}
            placeholder="2026-12-31T09:00:00Z or {{vars.dueDate}}"
          />
          <p className="text-[11px] text-[#475569] dark:text-slate-400">
            Supports static ISO-8601 UTC timestamps or dynamic variables like <code className="font-mono">{'{{vars.followUpAt}}'}</code>.
          </p>
        </div>
      )}
    </div>
  );
};
