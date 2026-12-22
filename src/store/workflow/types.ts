import type { Node, Edge, OnNodesChange, OnEdgesChange, OnConnect } from '@xyflow/react';
import type { StateCreator } from 'zustand';
import type {
  WorkflowNodeCustomData,
  WorkflowSchema,
  SavedWorkflowRecord,
  ExecutionLog,
  NodeType,
  ApprovalOutcome,
  NavigationTab,
  Environment,
  WorkflowInstance,
  ActionItemTask,
  SmartObjectEntity,
  SmartObjectField,
  SmartObjectRecord,
  UserRecord
} from '../../types/workflow';
import type { AppMode } from '../../services/workflowRepository';

export interface ValidationIssue {
  id: string;
  type: 'error' | 'warning';
  nodeId?: string;
  message: string;
}

export interface GraphSnapshot {
  nodes: Node<WorkflowNodeCustomData>[];
  edges: Edge[];
}

export interface StageStackItem {
  stageId: string;
  stageName: string;
  parentNodes: Node<WorkflowNodeCustomData>[];
  parentEdges: Edge[];
}

export interface GraphSlice {
  nodes: Node<WorkflowNodeCustomData>[];
  edges: Edge[];
  selectedNodeId: string | null;
  activeStageId: string | null;
  stageStack: StageStackItem[];

  // Undo / Redo history (capped at 30 states)
  historyPast: GraphSnapshot[];
  historyFuture: GraphSnapshot[];
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  clearHistory: () => void;

  // Graph & Stage actions
  onNodesChange: OnNodesChange<Node<WorkflowNodeCustomData>>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  setSelectedNodeId: (id: string | null) => void;
  addNode: (type: NodeType, position: { x: number; y: number }) => void;
  updateNodeData: (id: string, partialData: Partial<WorkflowNodeCustomData>) => void;
  deleteNode: (id: string) => void;
  addOutcomeToApproval: (nodeId: string, outcome: ApprovalOutcome) => void;
  removeOutcomeFromApproval: (nodeId: string, outcomeId: string) => void;
  updateOutcomeInApproval: (nodeId: string, outcomeId: string, updated: Partial<ApprovalOutcome>) => void;
  enterStage: (stageNodeId: string) => void;
  exitStage: () => void;
  navigateToStageBreadcrumb: (index: number) => void;
  resetCanvas: () => void;
}

export interface ExecutionSlice {
  isSimulating: boolean;
  activeSimNodeId: string | null;
  simulationLogs: ExecutionLog[];
  activeInstances: WorkflowInstance[];
  actionItemTasks: ActionItemTask[];

  resolveTask: (
    taskId: string,
    outcomeId: string,
    comment?: string,
    formPatch?: Record<string, unknown>
  ) => void;
  launchQuickWorkflow: (templateKey: 'onboarding' | 'expense' | 'itAccess') => void;
  startSimulation: () => void;
  stopSimulation: () => void;
  stepSimulation: () => void;
}

export interface DefinitionSlice {
  studioMode: 'list' | 'editor';
  activeWorkflowKey: string | null;
  activeWorkflowVersion: number;
  activeWorkflowCategory: string;
  workflowName: string;
  workflowDescription: string;
  savedWorkflows: SavedWorkflowRecord[];
  smartObjects: SmartObjectEntity[];
  smartObjectData: Record<string, SmartObjectRecord[]>;

  openWorkflowList: () => void;
  createNewWorkflow: (options?: {
    name?: string;
    description?: string;
    category?: string;
    templateKey?: 'onboarding' | 'expense' | 'itAccess' | 'empty';
  }) => void;
  editWorkflow: (id: string) => void;
  setWorkflowName: (name: string) => void;
  setWorkflowDescription: (desc: string) => void;
  setActiveWorkflowCategory: (category: string) => void;
  loadTemplate: (templateKey: 'onboarding' | 'expense' | 'itAccess' | 'empty') => void;
  exportWorkflowJson: () => WorkflowSchema;
  importWorkflowJson: (schema: WorkflowSchema) => void;
  saveWorkflowToDb: (customName?: string, changelog?: string) => SavedWorkflowRecord;
  publishNewVersion: (changelog?: string) => Promise<SavedWorkflowRecord>;
  loadWorkflowFromDb: (id: string) => void;
  deleteWorkflowFromDb: (id: string) => void;
  validateWorkflow: () => ValidationIssue[];

  createSmartObject: (entity: {
    name: string;
    displayName: string;
    description: string;
    category: string;
    fields?: SmartObjectField[];
  }) => Promise<SmartObjectEntity>;
  updateSmartObject: (id: string, updates: Partial<SmartObjectEntity>) => Promise<void>;
  deleteSmartObject: (id: string) => Promise<void>;
  addSmartObjectField: (smartObjectId: string, field: SmartObjectField) => void;
  deleteSmartObjectField: (smartObjectId: string, fieldName: string) => void;
  fetchSmartObjectRecords: (smartObjectId: string) => Promise<SmartObjectRecord[]>;
  addSmartObjectRecord: (smartObjectId: string, record: SmartObjectRecord) => Promise<void>;
  updateSmartObjectRecord: (smartObjectId: string, primaryKeyVal: string | number, record: SmartObjectRecord) => Promise<void>;
  deleteSmartObjectRecord: (smartObjectId: string, primaryKeyVal: string | number) => Promise<void>;
}

export interface SettingsSlice {
  theme: 'light' | 'dark';
  currentTab: NavigationTab;
  currentEnv: Environment;
  appMode: AppMode;
  isModeModalOpen: boolean;
  users: UserRecord[];

  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setCurrentTab: (tab: NavigationTab) => void;
  setCurrentEnv: (env: Environment) => void;
  openModeModal: () => void;
  closeModeModal: () => void;
  syncDataFromRepository: () => Promise<void>;
  addUser: (user: Omit<UserRecord, 'id'>) => Promise<UserRecord>;
  updateUser: (id: string, updates: Pick<UserRecord, 'name' | 'role' | 'group' | 'status'>) => Promise<UserRecord>;
  resetUserPassword: (id: string, newPassword: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
}

export type WorkflowState = GraphSlice & ExecutionSlice & DefinitionSlice & SettingsSlice;

export type WorkflowSliceCreator<T> = StateCreator<WorkflowState, [], [], T>;
