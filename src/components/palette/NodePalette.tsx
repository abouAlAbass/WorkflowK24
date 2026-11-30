import React from 'react';
import { 
  Play, 
  CheckCircle2, 
  Mail, 
  Flag, 
  GitBranch, 
  GripVertical, 
  FolderKanban, 
  Plus,
  Layers,
  Globe,
  Database,
  GitFork,
  GitMerge,
  Timer,
  Variable,
  X
} from 'lucide-react';
import type { NodeType } from '../../types/workflow';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';
import { useTheme } from '../../hooks/useTheme';

interface NodePaletteItem {
  type: NodeType;
  label: string;
  category: 'Triggers' | 'Tasks' | 'Notifications' | 'Integrations' | 'Logic' | 'Stages' | 'End';
  description: string;
  icon: React.ReactNode;
  colorClass: string;
  badgeBg: string;
}

const PALETTE_ITEMS: NodePaletteItem[] = [
  {
    type: 'trigger',
    label: 'Start / Trigger',
    category: 'Triggers',
    description: 'Defines event starting the workflow',
    icon: <Play className="w-3.5 h-3.5 text-[#059669]" />,
    colorClass: 'border-emerald-200 dark:border-emerald-800/80 hover:border-emerald-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-[#059669] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
  },
  {
    type: 'approval',
    label: 'Approval Task',
    category: 'Tasks',
    description: 'User or Group decision task with dynamic outcome handles',
    icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB]" />,
    colorClass: 'border-blue-200 dark:border-blue-800/80 hover:border-blue-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-blue-50 dark:bg-blue-950/60 text-[#2563EB] dark:text-blue-400 border border-blue-200 dark:border-blue-800'
  },
  {
    type: 'stage',
    label: 'Workflow Stage',
    category: 'Stages',
    description: 'Composite sub-process with isolated workflow logic & canvas',
    icon: <Layers className="w-3.5 h-3.5 text-[#6366F1]" />,
    colorClass: 'border-indigo-200 dark:border-indigo-800/80 hover:border-indigo-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-indigo-50 dark:bg-indigo-950/60 text-[#6366F1] dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
  },
  {
    type: 'sendEmail',
    label: 'Send Email',
    category: 'Notifications',
    description: 'Send automated email notification',
    icon: <Mail className="w-3.5 h-3.5 text-[#D97706]" />,
    colorClass: 'border-amber-200 dark:border-amber-800/80 hover:border-amber-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-amber-50 dark:bg-amber-950/60 text-[#D97706] dark:text-amber-400 border border-amber-200 dark:border-amber-800'
  },
  {
    type: 'http',
    label: 'HTTP / REST Call',
    category: 'Integrations',
    description: 'SSRF-safe REST API call via Connection with retry & mapping',
    icon: <Globe className="w-3.5 h-3.5 text-[#0891B2]" />,
    colorClass: 'border-cyan-200 dark:border-cyan-800/80 hover:border-cyan-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-cyan-50 dark:bg-cyan-950/60 text-[#0891B2] dark:text-cyan-400 border border-cyan-200 dark:border-cyan-800'
  },
  {
    type: 'smartObject',
    label: 'SmartObject Action',
    category: 'Integrations',
    description: 'Invoke a versioned SmartObject@Version method with typed mapping',
    icon: <Database className="w-3.5 h-3.5 text-[#0D9488]" />,
    colorClass: 'border-teal-200 dark:border-teal-800/80 hover:border-teal-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-teal-50 dark:bg-teal-950/60 text-[#0D9488] dark:text-teal-400 border border-teal-200 dark:border-teal-800'
  },
  {
    type: 'decision',
    label: 'Decision / Rule',
    category: 'Logic',
    description: 'Conditional logical branching (IF / THEN)',
    icon: <GitBranch className="w-3.5 h-3.5 text-[#7C3AED]" />,
    colorClass: 'border-purple-200 dark:border-purple-800/80 hover:border-purple-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-purple-50 dark:bg-purple-950/60 text-[#7C3AED] dark:text-purple-400 border border-purple-200 dark:border-purple-800'
  },
  {
    type: 'parallelSplit',
    label: 'Parallel Split',
    category: 'Logic',
    description: 'Fork execution into parallel tokens (all, conditional, dynamic_foreach)',
    icon: <GitFork className="w-3.5 h-3.5 text-[#0284C7]" />,
    colorClass: 'border-sky-200 dark:border-sky-800/80 hover:border-sky-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-sky-50 dark:bg-sky-950/60 text-[#0284C7] dark:text-sky-400 border border-sky-200 dark:border-sky-800'
  },
  {
    type: 'parallelJoin',
    label: 'Parallel Join',
    category: 'Logic',
    description: 'Resynchronize parallel branches (all, any, n_of_m) & merge variables',
    icon: <GitMerge className="w-3.5 h-3.5 text-[#0F766E]" />,
    colorClass: 'border-teal-200 dark:border-teal-800/80 hover:border-teal-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-teal-50 dark:bg-teal-950/60 text-[#0F766E] dark:text-teal-400 border border-teal-200 dark:border-teal-800'
  },
  {
    type: 'setVariable',
    label: 'Set Variable',
    category: 'Logic',
    description: 'Deterministic variable calculations, string concat & date helpers',
    icon: <Variable className="w-3.5 h-3.5 text-[#9333EA]" />,
    colorClass: 'border-purple-200 dark:border-purple-800/80 hover:border-purple-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-purple-50 dark:bg-purple-950/60 text-[#9333EA] dark:text-purple-400 border border-purple-200 dark:border-purple-800'
  },
  {
    type: 'timer',
    label: 'Timer / Delay',
    category: 'Logic',
    description: 'Pause execution until a relative delay or target UTC timestamp',
    icon: <Timer className="w-3.5 h-3.5 text-[#EA580C]" />,
    colorClass: 'border-orange-200 dark:border-orange-800/80 hover:border-orange-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-orange-50 dark:bg-orange-950/60 text-[#EA580C] dark:text-orange-400 border border-orange-200 dark:border-orange-800'
  },
  {
    type: 'end',
    label: 'End Event',
    category: 'End',
    description: 'Terminal outcome node for process execution',
    icon: <Flag className="w-3.5 h-3.5 text-[#DC2626]" />,
    colorClass: 'border-red-200 dark:border-red-800/80 hover:border-red-400 bg-white dark:bg-slate-800',
    badgeBg: 'bg-red-50 dark:bg-red-950/60 text-[#DC2626] dark:text-rose-400 border border-red-200 dark:border-red-800'
  }
];

interface NodePaletteProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const NodePalette: React.FC<NodePaletteProps> = ({
  isMobileOpen = false,
  onCloseMobile
}) => {
  const { addNode, loadTemplate, nodes } = useWorkflowStore();
  const { t } = useTheme();

  const onDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleQuickAdd = (type: NodeType) => {
    addNode(type, { x: 350 + Math.random() * 80, y: 200 + Math.random() * 80 });
    onCloseMobile?.();
  };

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}
      <aside
        className={`${
          isMobileOpen
            ? 'fixed inset-y-0 start-0 z-40 flex shadow-2xl'
            : 'hidden'
        } lg:flex lg:static lg:z-10 lg:shadow-xs w-72 max-w-[85vw] shrink-0 bg-[#F8FAFC] dark:bg-slate-900 border-e border-slate-200 dark:border-slate-800 flex-col h-full select-none text-[#0F172A] dark:text-slate-100 transition-colors`}
      >
        {/* Sidebar Header */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FolderKanban className="w-4 h-4 text-[#2563EB] dark:text-blue-400 shrink-0" />
            <h2 className="ty-panel-title truncate">
              {t.toolbox.title}
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="ty-badge num-tabular shrink-0 bg-slate-100 dark:bg-slate-800 text-[#475569] dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-700">
              {nodes.length} {t.toolbox.nodesCount}
            </span>
            {onCloseMobile && (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close node palette"
                className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

      {/* Preset Workflow Templates */}
      <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/60">
        <span className="ty-section block mb-1.5 px-1">
          {t.toolbox.sampleTemplates}
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => loadTemplate('onboarding')}
            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-slate-800 ty-badge !font-semibold !text-xs text-[#0F172A] dark:text-slate-200 text-start break-words leading-tight transition-colors shadow-2xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            title="Load Employee Onboarding Workflow"
          >
            {t.toolbox.templates.onboarding}
          </button>
          <button
            onClick={() => loadTemplate('expense')}
            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-slate-800 ty-badge !font-semibold !text-xs text-[#0F172A] dark:text-slate-200 text-start break-words leading-tight transition-colors shadow-2xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            title="Load Purchase Request Workflow"
          >
            {t.toolbox.templates.expense}
          </button>
          <button
            onClick={() => loadTemplate('itAccess')}
            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 bg-white dark:bg-slate-800 ty-badge !font-semibold !text-xs text-[#0F172A] dark:text-slate-200 text-start break-words leading-tight transition-colors shadow-2xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
            title="Load IT Access Request Workflow"
          >
            {t.toolbox.templates.itAccess}
          </button>
          <button
            onClick={() => loadTemplate('empty')}
            className="px-2 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-rose-300 dark:hover:border-rose-500 bg-white dark:bg-slate-800 ty-badge !font-semibold !text-xs text-[#DC2626] dark:text-rose-400 text-start break-words leading-tight transition-colors shadow-2xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-rose-500"
            title="Clear canvas"
          >
            {t.toolbox.templates.blank}
          </button>
        </div>
      </div>

      {/* 8. Compact Draggable Node Cards List - Fits 1080p without scrolling */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        <span className="ty-section block px-1 mb-1">
          {t.toolbox.dragDropComponents}
        </span>

        {PALETTE_ITEMS.map((item) => (
          <div
            key={item.type}
            draggable
            onDragStart={(e) => onDragStart(e, item.type)}
            className={`group p-2 rounded-xl border ${item.colorClass} transition-all duration-150 cursor-grab active:cursor-grabbing shadow-2xs hover:shadow-sm relative overflow-hidden`}
            title={item.description}
          >
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <div className="p-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 shadow-2xs shrink-0">
                  {item.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0">
                    <h3 className="ty-node-title min-w-0" title={item.label}>
                      {item.label}
                    </h3>
                    <span className={`ty-badge inline-block rounded flex-shrink-0 ${item.badgeBg}`}>
                      {item.category}
                    </span>
                  </div>
                  {/* Single-line description with ellipsis + hover tooltip */}
                  <p 
                    className="ty-node-desc line-clamp-2 mt-0.5" 
                    title={item.description}
                  >
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => handleQuickAdd(item.type)}
                  className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg text-[10px] bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-[#0F172A] dark:text-slate-100 transition-opacity cursor-pointer"
                  title={t.toolbox.quickAdd}
                  aria-label={`${t.toolbox.quickAdd}: ${item.label}`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <GripVertical className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-[11px] text-[#475569] dark:text-slate-400 flex items-center justify-between font-medium">
        <span>{t.toolbox.dragHint}</span>
      </div>
      </aside>
    </>
  );
};
