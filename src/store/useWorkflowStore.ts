import { create } from 'zustand';
import type { WorkflowState } from './workflow/types';
import { createGraphSlice } from './workflow/graphSlice';
import { createExecutionSlice } from './workflow/executionSlice';
import { createDefinitionSlice } from './workflow/definitionSlice';
import { createSettingsSlice } from './workflow/settingsSlice';

export type { ValidationIssue, GraphSnapshot, StageStackItem, WorkflowState } from './workflow/types';

export const useWorkflowStore = create<WorkflowState>((...a) => ({
  ...createGraphSlice(...a),
  ...createExecutionSlice(...a),
  ...createDefinitionSlice(...a),
  ...createSettingsSlice(...a)
}));
