import type { Node, Edge, Connection } from '@xyflow/react';
import type { WorkflowNodeCustomData } from '../../types/workflow';
import type { GraphSlice, GraphSnapshot } from './types';

export const MAX_UNDO_HISTORY = 30;

export function cloneSnapshot(
  nodes: Node<WorkflowNodeCustomData>[],
  edges: Edge[]
): GraphSnapshot {
  try {
    return structuredClone({ nodes, edges });
  } catch {
    return JSON.parse(JSON.stringify({ nodes, edges })) as GraphSnapshot;
  }
}

export function pushHistory(
  past: GraphSnapshot[],
  nodes: Node<WorkflowNodeCustomData>[],
  edges: Edge[]
): Pick<GraphSlice, 'historyPast' | 'historyFuture' | 'canUndo' | 'canRedo'> {
  const nextPast = [...past, cloneSnapshot(nodes, edges)].slice(-MAX_UNDO_HISTORY);
  return {
    historyPast: nextPast,
    historyFuture: [],
    canUndo: nextPast.length > 0,
    canRedo: false
  };
}

export const EMPTY_HISTORY: Pick<GraphSlice, 'historyPast' | 'historyFuture' | 'canUndo' | 'canRedo'> = {
  historyPast: [],
  historyFuture: [],
  canUndo: false,
  canRedo: false
};

export function embedSubWorkflow(
  parentNodes: Node<WorkflowNodeCustomData>[],
  stageId: string,
  subNodes: Node<WorkflowNodeCustomData>[],
  subEdges: Edge[]
): Node<WorkflowNodeCustomData>[] {
  return parentNodes.map((node) => {
    if (node.id !== stageId) return node;
    return {
      ...node,
      data: {
        ...node.data,
        stageData: {
          ...node.data.stageData!,
          subWorkflow: { nodes: subNodes, edges: subEdges }
        }
      }
    };
  });
}

export function buildConnectedEdge(
  connection: Connection,
  nodes: Node<WorkflowNodeCustomData>[]
): Edge {
  const sourceNode = nodes.find((n) => n.id === connection.source);
  let label = '';
  let strokeColor = '#0284c7';

  if (sourceNode?.data.nodeType === 'approval' && sourceNode.data.approvalData && connection.sourceHandle) {
    const outcome = sourceNode.data.approvalData.outcomes.find((o) => o.id === connection.sourceHandle);
    if (outcome) {
      label = outcome.label;
      strokeColor = outcome.color;
    }
  } else if (sourceNode?.data.nodeType === 'decision' && sourceNode.data.decisionData && connection.sourceHandle) {
    if (connection.sourceHandle === 'decision-true') {
      label = sourceNode.data.decisionData.trueOutcomeLabel || 'True';
      strokeColor = '#16a34a';
    } else {
      label = sourceNode.data.decisionData.falseOutcomeLabel || 'False';
      strokeColor = '#dc2626';
    }
  }

  return {
    ...connection,
    id: `edge-${connection.source}-${connection.sourceHandle || 'default'}-${connection.target}-${Date.now()}`,
    animated: true,
    label,
    style: { stroke: strokeColor, strokeWidth: 2 }
  };
}
