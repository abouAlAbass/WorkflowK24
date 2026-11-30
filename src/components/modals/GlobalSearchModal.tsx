import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Search,
  Workflow,
  FileSpreadsheet,
  Database,
  Activity,
  Inbox,
  X,
  CornerDownLeft
} from 'lucide-react';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';
import { useSmartFormStore } from '../../store/useSmartFormStore';
import type { NavigationTab } from '../../types/workflow';
import { canAccessRoute } from '../../types/roles';

export interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
  userRole?: string;
  isConnected?: boolean;
}

type SearchCategory = 'workflow' | 'smartform' | 'smartobject' | 'instance' | 'task';

interface SearchResultItem {
  id: string;
  category: SearchCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  targetTab: NavigationTab;
  onSelect: () => void;
}

const CATEGORY_META: Record<SearchCategory, { label: string; badgeClass: string }> = {
  workflow: {
    label: 'Workflow',
    badgeClass: 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800'
  },
  smartform: {
    label: 'SmartForm',
    badgeClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800'
  },
  smartobject: {
    label: 'SmartObject',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
  },
  instance: {
    label: 'Instance',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800'
  },
  task: {
    label: 'Task',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
  }
};

function renderCategoryIcon(category: SearchCategory) {
  switch (category) {
    case 'workflow':
      return <Workflow className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />;
    case 'smartform':
      return <FileSpreadsheet className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />;
    case 'smartobject':
      return <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />;
    case 'instance':
      return <Activity className="w-4 h-4 text-cyan-600 dark:text-cyan-400 shrink-0" />;
    case 'task':
      return <Inbox className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
  }
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  initialQuery = '',
  userRole,
  isConnected = false
}) => {
  const {
    workflowName,
    savedWorkflows,
    smartObjects,
    activeInstances,
    actionItemTasks,
    setCurrentTab,
    loadWorkflowFromDb
  } = useWorkflowStore();

  const forms = useSmartFormStore((s) => s.forms);
  const selectForm = useSmartFormStore((s) => s.selectForm);

  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen, initialQuery]);

  const canNavigate = useCallback(
    (tab: NavigationTab) => {
      if (!isConnected || !userRole) return true;
      return canAccessRoute(userRole, tab);
    },
    [isConnected, userRole]
  );

  const allItems = useMemo<SearchResultItem[]>(() => {
    const items: SearchResultItem[] = [];

    if (canNavigate('designer')) {
      const hasCurrentInSaved = savedWorkflows.some((w) => w.name === workflowName);
      if (workflowName && !hasCurrentInSaved) {
        items.push({
          id: 'wf-active',
          category: 'workflow',
          categoryLabel: 'Workflows',
          title: workflowName,
          subtitle: 'Active Designer Canvas',
          targetTab: 'designer',
          onSelect: () => setCurrentTab('designer')
        });
      }
      for (const wf of savedWorkflows) {
        items.push({
          id: `wf-${wf.id}`,
          category: 'workflow',
          categoryLabel: 'Workflows',
          title: wf.name,
          subtitle: `Saved ${wf.savedAt}`,
          targetTab: 'designer',
          onSelect: () => {
            loadWorkflowFromDb(wf.id);
            setCurrentTab('designer');
          }
        });
      }
    }

    if (canNavigate('smartforms')) {
      for (const form of forms) {
        items.push({
          id: `sf-${form.id}`,
          category: 'smartform',
          categoryLabel: 'SmartForms',
          title: form.title || form.name,
          subtitle: `${form.category} • ${form.status} • ${form.fields.length} fields`,
          targetTab: 'smartforms',
          onSelect: () => {
            selectForm(form.id);
            setCurrentTab('smartforms');
          }
        });
      }
    }

    if (canNavigate('smartobjects')) {
      for (const so of smartObjects) {
        items.push({
          id: `so-${so.id}`,
          category: 'smartobject',
          categoryLabel: 'SmartObjects',
          title: so.displayName || so.name,
          subtitle: `${so.name} • ${so.category} • ${so.fields.length} fields`,
          targetTab: 'smartobjects',
          onSelect: () => setCurrentTab('smartobjects')
        });
      }
    }

    if (canNavigate('instances')) {
      for (const inst of activeInstances) {
        items.push({
          id: `inst-${inst.id}`,
          category: 'instance',
          categoryLabel: 'Active Instances',
          title: `${inst.id} — ${inst.workflowName}`,
          subtitle: `${inst.status} • ${inst.currentStep} • ${inst.requester}`,
          targetTab: 'instances',
          onSelect: () => setCurrentTab('instances')
        });
      }
    }

    if (canNavigate('tasks')) {
      for (const task of actionItemTasks) {
        items.push({
          id: `task-${task.id}`,
          category: 'task',
          categoryLabel: 'Pending Tasks',
          title: task.title,
          subtitle: `${task.workflowName} • ${task.requester} • Due ${task.dueDate}`,
          targetTab: 'tasks',
          onSelect: () => setCurrentTab('tasks')
        });
      }
    }

    return items;
  }, [
    canNavigate,
    workflowName,
    savedWorkflows,
    forms,
    smartObjects,
    activeInstances,
    actionItemTasks,
    setCurrentTab,
    loadWorkflowFromDb,
    selectForm
  ]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.categoryLabel.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleSelect = useCallback(
    (item: SearchResultItem) => {
      item.onSelect();
      onClose();
    },
    [onClose]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredItems.length);
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (filteredItems.length > 0) {
        setActiveIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      }
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const current = filteredItems[activeIndex];
      if (current) {
        handleSelect(current);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-slate-950/50 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Global Search"
        data-testid="global-search-modal"
        className="w-[calc(100vw-2rem)] sm:w-full max-w-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl overflow-y-auto flex flex-col max-h-[90vh]"
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <label htmlFor="global-search-input" className="sr-only">
            Search workflows, SmartForms, SmartObjects, instances, and tasks
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search workflows, SmartForms, SmartObjects, instances, tasks..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close global search"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div
          role="listbox"
          aria-label="Global search results"
          className="flex-1 overflow-y-auto p-2 space-y-1"
        >
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No matching workflows, forms, SmartObjects, instances, or tasks found.
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const meta = CATEGORY_META[item.category];
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelect(item)}
                  className={`w-full text-start px-3 py-2.5 rounded-xl flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/60 ring-1 ring-blue-300 dark:ring-blue-700'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    {renderCategoryIcon(item.category)}
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    {isSelected && <CornerDownLeft className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px]">
                ↑↓
              </kbd>{' '}
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px]">
                Enter
              </kbd>{' '}
              Open
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[10px]">
                Esc
              </kbd>{' '}
              Close
            </span>
          </div>
          <span className="font-mono">{filteredItems.length} results</span>
        </div>
      </div>
    </div>
  );
};
