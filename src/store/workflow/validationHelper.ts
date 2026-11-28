import type { Node, Edge } from '@xyflow/react';
import type { WorkflowNodeCustomData } from '../../types/workflow';
import type { StageStackItem, ValidationIssue } from './types';
import { embedSubWorkflow } from './graphHelpers';

export function flattenStageGraph(
  nodes: Node<WorkflowNodeCustomData>[],
  edges: Edge[],
  stageStack: StageStackItem[]
): { rootNodes: Node<WorkflowNodeCustomData>[]; rootEdges: Edge[] } {
  if (stageStack.length === 0) {
    return { rootNodes: nodes, rootEdges: edges };
  }

  let currentNodes = nodes;
  let currentEdges = edges;
  const stack = [...stageStack];
  while (stack.length > 0) {
    const top = stack.pop()!;
    currentNodes = embedSubWorkflow(top.parentNodes, top.stageId, currentNodes, currentEdges);
    currentEdges = top.parentEdges;
  }
  return { rootNodes: currentNodes, rootEdges: currentEdges };
}

export function validateWorkflowGraph(
  nodes: Node<WorkflowNodeCustomData>[],
  edges: Edge[]
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!nodes.some((n) => n.data.nodeType === 'trigger')) {
    issues.push({
      id: 'val-no-trigger',
      type: 'error',
      message: 'Workflow must have at least one Start/Trigger node.'
    });
  }
  if (!nodes.some((n) => n.data.nodeType === 'end')) {
    issues.push({
      id: 'val-no-end',
      type: 'error',
      message: 'Workflow must have at least one End Event node.'
    });
  }

  nodes.forEach((node) => {
    const hasIncoming = edges.some((e) => e.target === node.id);
    const hasOutgoing = edges.some((e) => e.source === node.id);

    if (node.data.nodeType !== 'trigger' && !hasIncoming) {
      issues.push({
        id: `val-unreachable-${node.id}`,
        type: 'warning',
        nodeId: node.id,
        message: `Node "${node.data.label}" is unreachable (no incoming connections).`
      });
    }
    if (node.data.nodeType !== 'end' && !hasOutgoing) {
      issues.push({
        id: `val-deadend-${node.id}`,
        type: 'warning',
        nodeId: node.id,
        message: `Node "${node.data.label}" is a dead end (no outbound connections).`
      });
    }
    if (node.data.nodeType === 'approval' && node.data.approvalData) {
      if (!node.data.approvalData.assignee.trim()) {
        issues.push({
          id: `val-assignee-${node.id}`,
          type: 'error',
          nodeId: node.id,
          message: `Approval Task "${node.data.label}" is missing an Assignee User/Group.`
        });
      }
      if (!node.data.approvalData.outcomes || node.data.approvalData.outcomes.length === 0) {
        issues.push({
          id: `val-outcomes-${node.id}`,
          type: 'error',
          nodeId: node.id,
          message: `Approval Task "${node.data.label}" must have at least 1 decision outcome.`
        });
      }
    }
    if (node.data.nodeType === 'sendEmail' && node.data.sendEmailData && !node.data.sendEmailData.to.trim()) {
      issues.push({
        id: `val-email-to-${node.id}`,
        type: 'error',
        nodeId: node.id,
        message: `Send Email node "${node.data.label}" is missing Recipient (To).`
      });
    }
  });

  return issues;
}
