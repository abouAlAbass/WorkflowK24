import { applyNodeChanges, applyEdgeChanges, addEdge } from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import type { WorkflowNodeCustomData } from '../../types/workflow';
import type { GraphSlice, WorkflowSliceCreator } from './types';
import { INITIAL_NODES, INITIAL_EDGES } from './initialGraph';
import { buildDefaultStageSubWorkflow, createWorkflowNodeData } from './nodeFactory';
import {
  MAX_UNDO_HISTORY,
  EMPTY_HISTORY,
  cloneSnapshot,
  pushHistory,
  embedSubWorkflow,
  buildConnectedEdge
} from './graphHelpers';

export { MAX_UNDO_HISTORY };

export const createGraphSlice: WorkflowSliceCreator<GraphSlice> = (set, get) => ({
  nodes: INITIAL_NODES,
  edges: INITIAL_EDGES,
  selectedNodeId: 'node-approval-manager',
  activeStageId: null,
  stageStack: [],
  ...EMPTY_HISTORY,

  undo: () => {
    const { historyPast, historyFuture, nodes, edges, selectedNodeId } = get();
    if (historyPast.length === 0) return;

    const previous = historyPast[historyPast.length - 1];
    const nextPast = historyPast.slice(0, -1);
    const nextFuture = [cloneSnapshot(nodes, edges), ...historyFuture].slice(0, MAX_UNDO_HISTORY);

    set({
      nodes: previous.nodes,
      edges: previous.edges,
      historyPast: nextPast,
      historyFuture: nextFuture,
      canUndo: nextPast.length > 0,
      canRedo: nextFuture.length > 0,
      selectedNodeId: previous.nodes.some((n) => n.id === selectedNodeId) ? selectedNodeId : null
    });
  },

  redo: () => {
    const { historyPast, historyFuture, nodes, edges, selectedNodeId } = get();
    if (historyFuture.length === 0) return;

    const next = historyFuture[0];
    const nextFuture = historyFuture.slice(1);
    const nextPast = [...historyPast, cloneSnapshot(nodes, edges)].slice(-MAX_UNDO_HISTORY);

    set({
      nodes: next.nodes,
      edges: next.edges,
      historyPast: nextPast,
      historyFuture: nextFuture,
      canUndo: nextPast.length > 0,
      canRedo: nextFuture.length > 0,
      selectedNodeId: next.nodes.some((n) => n.id === selectedNodeId) ? selectedNodeId : null
    });
  },

  clearHistory: () => set({ ...EMPTY_HISTORY }),

  onNodesChange: (changes) => {
    const state = get();
    const shouldRecord = changes.some(
      (c) => c.type === 'remove' || (c.type === 'position' && c.dragging === false)
    );
    set({
      nodes: applyNodeChanges(changes, state.nodes),
      ...(shouldRecord ? pushHistory(state.historyPast, state.nodes, state.edges) : {})
    });
  },

  onEdgesChange: (changes) => {
    const state = get();
    const shouldRecord = changes.some((c) => c.type === 'remove');
    set({
      edges: applyEdgeChanges(changes, state.edges),
      ...(shouldRecord ? pushHistory(state.historyPast, state.nodes, state.edges) : {})
    });
  },

  onConnect: (connection) => {
    const state = get();
    const newEdge = buildConnectedEdge(connection, state.nodes);
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      edges: addEdge(newEdge, state.edges)
    });
  },

  setSelectedNodeId: (id) => set({ selectedNodeId: id }),

  addNode: (type, position) => {
    const state = get();
    const newId = `node-${type}-${Date.now().toString().slice(-4)}`;
    const newNode: Node<WorkflowNodeCustomData> = {
      id: newId,
      type,
      position,
      data: createWorkflowNodeData(type)
    };
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      nodes: [...state.nodes, newNode],
      selectedNodeId: newId
    });
  },

  updateNodeData: (id, partialData) => {
    const state = get();
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      nodes: state.nodes.map((node) =>
        node.id === id ? { ...node, data: { ...node.data, ...partialData } } : node
      )
    });
  },

  deleteNode: (id) => {
    const state = get();
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      nodes: state.nodes.filter((n) => n.id !== id),
      edges: state.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId
    });
  },

  addOutcomeToApproval: (nodeId, outcome) => {
    const state = get();
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      nodes: state.nodes.map((node) =>
        node.id === nodeId && node.data.approvalData
          ? {
              ...node,
              data: {
                ...node.data,
                approvalData: {
                  ...node.data.approvalData,
                  outcomes: [...node.data.approvalData.outcomes, outcome]
                }
              }
            }
          : node
      )
    });
  },

  removeOutcomeFromApproval: (nodeId, outcomeId) => {
    const state = get();
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      nodes: state.nodes.map((node) =>
        node.id === nodeId && node.data.approvalData
          ? {
              ...node,
              data: {
                ...node.data,
                approvalData: {
                  ...node.data.approvalData,
                  outcomes: node.data.approvalData.outcomes.filter((o) => o.id !== outcomeId)
                }
              }
            }
          : node
      ),
      edges: state.edges.filter((e) => !(e.source === nodeId && e.sourceHandle === outcomeId))
    });
  },

  updateOutcomeInApproval: (nodeId, outcomeId, updated) => {
    const state = get();
    set({
      ...pushHistory(state.historyPast, state.nodes, state.edges),
      nodes: state.nodes.map((node) =>
        node.id === nodeId && node.data.approvalData
          ? {
              ...node,
              data: {
                ...node.data,
                approvalData: {
                  ...node.data.approvalData,
                  outcomes: node.data.approvalData.outcomes.map((o) =>
                    o.id === outcomeId ? { ...o, ...updated } : o
                  )
                }
              }
            }
          : node
      ),
      edges: state.edges.map((edge) =>
        edge.source === nodeId && edge.sourceHandle === outcomeId && updated.label
          ? { ...edge, label: updated.label, style: { ...edge.style, stroke: updated.color || edge.style?.stroke } }
          : edge
      )
    });
  },

  enterStage: (stageNodeId) => {
    const state = get();
    const stageNode = state.nodes.find((n) => n.id === stageNodeId);
    if (!stageNode || stageNode.data.nodeType !== 'stage') return;

    const currentStageName = stageNode.data.stageData?.stageName || stageNode.data.label || 'Workflow Stage';
    const existingSub = stageNode.data.stageData?.subWorkflow;
    const subWorkflow =
      existingSub && existingSub.nodes && existingSub.nodes.length > 0
        ? existingSub
        : buildDefaultStageSubWorkflow(currentStageName);

    set({
      stageStack: [
        ...state.stageStack,
        { stageId: stageNodeId, stageName: currentStageName, parentNodes: state.nodes, parentEdges: state.edges }
      ],
      activeStageId: stageNodeId,
      nodes: subWorkflow.nodes as Node<WorkflowNodeCustomData>[],
      edges: subWorkflow.edges as Edge[],
      selectedNodeId: null,
      ...EMPTY_HISTORY
    });
  },

  exitStage: () => {
    const state = get();
    if (state.stageStack.length === 0) return;

    const lastStackItem = state.stageStack[state.stageStack.length - 1];
    const newStack = state.stageStack.slice(0, -1);
    const updatedParentNodes = embedSubWorkflow(
      lastStackItem.parentNodes,
      lastStackItem.stageId,
      state.nodes,
      state.edges
    );

    set({
      stageStack: newStack,
      activeStageId: newStack.length > 0 ? newStack[newStack.length - 1].stageId : null,
      nodes: updatedParentNodes,
      edges: lastStackItem.parentEdges,
      selectedNodeId: lastStackItem.stageId,
      ...EMPTY_HISTORY
    });
  },

  navigateToStageBreadcrumb: (index) => {
    const state = get();
    if (state.stageStack.length === 0) return;
    if (index !== -1 && index >= state.stageStack.length - 1) return;

    let currentNodes = state.nodes;
    let currentEdges = state.edges;
    const stack = [...state.stageStack];
    const targetLength = index === -1 ? 0 : index + 1;

    while (stack.length > targetLength) {
      const top = stack.pop()!;
      currentNodes = embedSubWorkflow(top.parentNodes, top.stageId, currentNodes, currentEdges);
      currentEdges = top.parentEdges;
    }

    set({
      stageStack: stack,
      activeStageId: stack[stack.length - 1]?.stageId || null,
      nodes: currentNodes,
      edges: currentEdges,
      selectedNodeId: null,
      ...EMPTY_HISTORY
    });
  },

  resetCanvas: () => {
    const state = get();
    const historyUpdate =
      state.nodes.length > 0 || state.edges.length > 0
        ? pushHistory(state.historyPast, state.nodes, state.edges)
        : {};

    set({
      ...historyUpdate,
      nodes: [],
      edges: [],
      selectedNodeId: null,
      workflowName: 'New Workflow',
      workflowDescription: ''
    });
  }
});
