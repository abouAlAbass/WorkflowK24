import type { Node, Edge } from '@xyflow/react';
import type { WorkflowNodeCustomData } from '../../types/workflow';
import { INITIAL_NODES, INITIAL_EDGES } from './initialGraph';

export interface WorkflowTemplatePayload {
  workflowName: string;
  workflowDescription: string;
  nodes: Node<WorkflowNodeCustomData>[];
  edges: Edge[];
  selectedNodeId: string | null;
}

export function getWorkflowTemplate(
  templateKey: 'onboarding' | 'expense' | 'itAccess' | 'empty'
): WorkflowTemplatePayload {
  if (templateKey === 'onboarding') {
    return {
      nodes: INITIAL_NODES,
      edges: INITIAL_EDGES,
      workflowName: 'Employee Onboarding Approval Workflow',
      workflowDescription: 'Tamam automated workflow for employee hiring & department head approval.',
      selectedNodeId: 'node-approval-manager'
    };
  }

  if (templateKey === 'expense') {
    return {
      workflowName: 'Executive Purchase Request Workflow',
      workflowDescription: 'Multi-level approval process with dynamic amount branching.',
      nodes: [
        {
          id: 'exp-start',
          type: 'trigger',
          position: { x: 100, y: 200 },
          data: {
            nodeType: 'trigger',
            label: 'Expense Submitted',
            triggerData: {
              label: 'Expense Form',
              triggerType: 'form',
              eventName: 'Expense_Submission',
              variables: [
                { name: 'Amount', type: 'number', defaultValue: '7500' },
                { name: 'Category', type: 'string', defaultValue: 'Software License' }
              ]
            }
          }
        },
        {
          id: 'exp-decision',
          type: 'decision',
          position: { x: 380, y: 190 },
          data: {
            nodeType: 'decision',
            label: 'Amount > $5,000?',
            decisionData: {
              label: 'Amount > $5,000?',
              conditions: [{ id: '1', field: 'Amount', operator: 'greater_than', value: '5000' }],
              trueOutcomeLabel: 'Yes (> $5k)',
              falseOutcomeLabel: 'No (Auto Approve)'
            }
          }
        },
        {
          id: 'exp-vp-approval',
          type: 'approval',
          position: { x: 700, y: 100 },
          data: {
            nodeType: 'approval',
            label: 'VP Finance Approval',
            approvalData: {
              label: 'VP Finance Approval',
              assignmentType: 'group',
              assignee: 'Finance Executives',
              outcomes: [
                { id: 'vp-approve', label: 'Approve Payment', color: '#16a34a' },
                { id: 'vp-reject', label: 'Deny Request', color: '#dc2626' }
              ]
            }
          }
        },
        {
          id: 'exp-email-notify',
          type: 'sendEmail',
          position: { x: 1020, y: 120 },
          data: {
            nodeType: 'sendEmail',
            label: 'Notify Accounts Payable',
            sendEmailData: {
              label: 'Notify Accounts Payable',
              to: 'ap@company.com',
              subject: 'Payment Approved - ${Amount}',
              body: 'The purchase of ${Category} for ${Amount} was approved.'
            }
          }
        },
        {
          id: 'exp-end',
          type: 'end',
          position: { x: 1320, y: 220 },
          data: {
            nodeType: 'end',
            label: 'Expense Processed',
            endData: {
              label: 'Expense Processed',
              status: 'completed',
              message: 'Expense workflow completed.'
            }
          }
        }
      ],
      edges: [
        { id: 'e1', source: 'exp-start', target: 'exp-decision', animated: true, style: { stroke: '#0284c7', strokeWidth: 2 } },
        { id: 'e2', source: 'exp-decision', sourceHandle: 'decision-true', target: 'exp-vp-approval', label: 'Yes (> $5k)', animated: true, style: { stroke: '#16a34a', strokeWidth: 2 } },
        { id: 'e3', source: 'exp-decision', sourceHandle: 'decision-false', target: 'exp-end', label: 'No (Auto Approve)', animated: true, style: { stroke: '#64748b', strokeWidth: 2 } },
        { id: 'e4', source: 'exp-vp-approval', sourceHandle: 'vp-approve', target: 'exp-email-notify', label: 'Approve Payment', animated: true, style: { stroke: '#16a34a', strokeWidth: 2 } },
        { id: 'e5', source: 'exp-email-notify', target: 'exp-end', animated: true, style: { stroke: '#64748b', strokeWidth: 2 } }
      ],
      selectedNodeId: 'exp-decision'
    };
  }

  if (templateKey === 'itAccess') {
    return {
      workflowName: 'IT System Access Provisioning',
      workflowDescription: 'Automated role-based access request workflow.',
      nodes: [
        {
          id: 'it-start',
          type: 'trigger',
          position: { x: 100, y: 200 },
          data: {
            nodeType: 'trigger',
            label: 'Access Requested',
            triggerData: { label: 'Access Portal', triggerType: 'webhook', eventName: 'Access_Grant_Event', variables: [] }
          }
        },
        {
          id: 'it-approval',
          type: 'approval',
          position: { x: 420, y: 180 },
          data: {
            nodeType: 'approval',
            label: 'Security Admin Review',
            approvalData: {
              label: 'Security Admin Review',
              assignmentType: 'group',
              assignee: 'IT Security Officers',
              outcomes: [
                { id: 'it-grant', label: 'Grant Access', color: '#16a34a' },
                { id: 'it-deny', label: 'Deny Access', color: '#dc2626' }
              ]
            }
          }
        },
        {
          id: 'it-end',
          type: 'end',
          position: { x: 800, y: 200 },
          data: {
            nodeType: 'end',
            label: 'Provisioning Done',
            endData: { label: 'Provisioning Done', status: 'completed', message: 'Access request handled.' }
          }
        }
      ],
      edges: [
        { id: 'it-e1', source: 'it-start', target: 'it-approval', animated: true, style: { stroke: '#0284c7', strokeWidth: 2 } },
        { id: 'it-e2', source: 'it-approval', sourceHandle: 'it-grant', target: 'it-end', label: 'Grant Access', animated: true, style: { stroke: '#16a34a', strokeWidth: 2 } }
      ],
      selectedNodeId: 'it-approval'
    };
  }

  return {
    nodes: [],
    edges: [],
    workflowName: 'Untitled Workflow',
    workflowDescription: '',
    selectedNodeId: null
  };
}
