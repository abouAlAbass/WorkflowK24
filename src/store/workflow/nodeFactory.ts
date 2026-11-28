import type { Node, Edge } from '@xyflow/react';
import type { NodeType, WorkflowNodeCustomData } from '../../types/workflow';

export function buildDefaultStageSubWorkflow(stageName: string): {
  nodes: Node<WorkflowNodeCustomData>[];
  edges: Edge[];
} {
  const timestamp = Date.now().toString().slice(-4);
  const startId = `sub-start-${timestamp}`;
  const actionId = `sub-action-${timestamp}`;
  const endId = `sub-end-${timestamp}`;

  const nodes: Node<WorkflowNodeCustomData>[] = [
    {
      id: startId,
      type: 'trigger',
      position: { x: 120, y: 180 },
      data: {
        nodeType: 'trigger',
        label: 'Stage Entry Trigger',
        triggerData: {
          label: 'Stage Entry',
          triggerType: 'form',
          eventName: `${stageName.replace(/\s+/g, '_')}_Start`,
          variables: []
        }
      }
    },
    {
      id: actionId,
      type: 'approval',
      position: { x: 440, y: 160 },
      data: {
        nodeType: 'approval',
        label: 'Stage Review Task',
        approvalData: {
          label: `${stageName} Review`,
          assignmentType: 'user',
          assignee: 'stage.reviewer@company.com',
          outcomes: [
            { id: 'approve', label: 'Approve & Next', color: '#16a34a' },
            { id: 'reject', label: 'Reject Stage', color: '#dc2626' }
          ]
        }
      }
    },
    {
      id: endId,
      type: 'end',
      position: { x: 800, y: 180 },
      data: {
        nodeType: 'end',
        label: 'Stage Complete',
        endData: {
          label: 'Stage Complete',
          status: 'completed',
          message: `${stageName} executed successfully.`
        }
      }
    }
  ];

  const edges: Edge[] = [
    {
      id: `edge-${startId}-${actionId}`,
      source: startId,
      target: actionId,
      animated: true,
      style: { stroke: '#6366f1', strokeWidth: 2 }
    },
    {
      id: `edge-${actionId}-${endId}`,
      source: actionId,
      sourceHandle: 'approve',
      target: endId,
      label: 'Approve & Next',
      animated: true,
      style: { stroke: '#16a34a', strokeWidth: 2 }
    }
  ];

  return { nodes, edges };
}

export function createWorkflowNodeData(type: NodeType): WorkflowNodeCustomData {
  const nodeData: WorkflowNodeCustomData = {
    nodeType: type,
    label: `${type.charAt(0).toUpperCase() + type.slice(1)} Node`
  };

  if (type === 'trigger') {
    nodeData.label = 'New Event Trigger';
    nodeData.triggerData = {
      label: 'Form Submission',
      triggerType: 'form',
      eventName: 'New_Record_Trigger',
      variables: [{ name: 'RequesterEmail', type: 'string', defaultValue: 'user@company.com' }],
      description: 'Triggers workflow execution'
    };
  } else if (type === 'approval') {
    nodeData.label = 'Manager Approval Task';
    nodeData.approvalData = {
      label: 'Manager Approval Task',
      assignmentType: 'user',
      assignee: 'mohamed.fetni@company.com',
      allowReassignment: true,
      dueDateDays: 2,
      outcomes: [
        { id: `outcome-approve-${Date.now()}`, label: 'Approve', color: '#16a34a' },
        { id: `outcome-reject-${Date.now()}`, label: 'Reject', color: '#dc2626' }
      ],
      description: 'User or Group decision task'
    };
  } else if (type === 'sendEmail') {
    nodeData.label = 'Send Email Notification';
    nodeData.sendEmailData = {
      label: 'Send Email Notification',
      to: '{RequesterEmail}',
      subject: 'Notification from Tamam Workflow',
      body: 'Hello,\n\nYour workflow step has been processed.',
      isHtml: false
    };
  } else if (type === 'end') {
    nodeData.label = 'End Workflow';
    nodeData.endData = {
      label: 'End Workflow',
      status: 'completed',
      message: 'Workflow finished.'
    };
  } else if (type === 'decision') {
    nodeData.label = 'Check Amount Decision';
    nodeData.decisionData = {
      label: 'Check Amount Decision',
      conditions: [{ id: 'c1', field: 'Amount', operator: 'greater_than', value: '5000' }],
      trueOutcomeLabel: 'Yes (> $5k)',
      falseOutcomeLabel: 'No (<= $5k)'
    };
  } else if (type === 'http') {
    nodeData.label = 'HTTP Request';
    nodeData.httpData = {
      label: 'HTTP Request',
      connectionRef: '',
      method: 'GET',
      path: '/v1/resource/{{vars.id}}',
      responseMapping: {},
      onBusinessError: {}
    };
  } else if (type === 'smartObject') {
    nodeData.label = 'SmartObject Action';
    nodeData.smartObjectData = {
      label: 'SmartObject Action',
      smartObjectRef: '',
      methodName: '',
      inputMapping: {},
      outputMapping: {},
      onBusinessError: {}
    };
  } else if (type === 'parallelSplit') {
    nodeData.label = 'Parallel Split';
    nodeData.splitData = {
      label: 'Parallel Split',
      mode: 'all',
      itemVariable: 'item',
      onBranchFailure: 'fail_instance'
    };
  } else if (type === 'parallelJoin') {
    nodeData.label = 'Parallel Join';
    nodeData.joinData = {
      label: 'Parallel Join',
      policy: 'all',
      onRemaining: 'cancel',
      mergeStrategy: 'error_on_conflict'
    };
  } else if (type === 'timer') {
    nodeData.label = 'Wait Timer';
    nodeData.timerData = {
      label: 'Wait Timer',
      mode: 'delay',
      delaySeconds: 60
    };
  } else if (type === 'setVariable') {
    nodeData.label = 'Set Variable';
    nodeData.setVariableData = {
      label: 'Set Variable',
      assignments: [{ targetVar: 'computedValue', expression: '{{vars.amount}} * 1.2' }]
    };
  } else if (type === 'stage') {
    const stageName = 'New Workflow Stage';
    nodeData.label = stageName;
    nodeData.stageData = {
      label: stageName,
      stageName,
      description: 'Composite sub-process containing its own isolated workflow logic.',
      stageColor: '#6366F1',
      subWorkflow: buildDefaultStageSubWorkflow(stageName)
    };
  }

  return nodeData;
}
