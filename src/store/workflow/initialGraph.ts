import type { Node, Edge } from '@xyflow/react';
import type { WorkflowNodeCustomData } from '../../types/workflow';

export const INITIAL_NODES: Node<WorkflowNodeCustomData>[] = [
  {
    id: 'node-start',
    type: 'trigger',
    position: { x: 100, y: 250 },
    data: {
      nodeType: 'trigger',
      label: 'New Hire Submitted',
      triggerData: {
        label: 'New Hire Form',
        triggerType: 'form',
        eventName: 'Onboarding_Submit_V1',
        variables: [
          { name: 'EmployeeName', type: 'string', defaultValue: 'Sofiane Haddad' },
          { name: 'Department', type: 'string', defaultValue: 'Engineering' },
          { name: 'Salary', type: 'number', defaultValue: '120000' }
        ],
        description: 'Fired when HR submits a new employee record form'
      }
    }
  },
  {
    id: 'node-approval-manager',
    type: 'approval',
    position: { x: 420, y: 220 },
    data: {
      nodeType: 'approval',
      label: 'Department Head Approval',
      approvalData: {
        label: 'Department Head Approval',
        assignmentType: 'group',
        assignee: 'Engineering Managers',
        allowReassignment: true,
        dueDateDays: 3,
        outcomes: [
          { id: 'outcome-approve', label: 'Approve', color: '#16a34a' },
          { id: 'outcome-reject', label: 'Reject', color: '#dc2626' },
          { id: 'outcome-info', label: 'Request Info', color: '#d97706' }
        ],
        description: 'Requires approval from the Engineering Manager group'
      }
    }
  },
  {
    id: 'node-email-welcome',
    type: 'sendEmail',
    position: { x: 800, y: 120 },
    data: {
      nodeType: 'sendEmail',
      label: 'Send Welcome Package',
      sendEmailData: {
        label: 'Send Welcome Package',
        to: '{Employee.Email}',
        subject: 'Welcome to the Team, {EmployeeName}!',
        body: 'Hi {EmployeeName},\n\nWe are excited to welcome you to the {Department} department at our company!\nYour onboarding starts next Monday.\n\nBest regards,\nHR Team',
        isHtml: true
      }
    }
  },
  {
    id: 'node-email-reject',
    type: 'sendEmail',
    position: { x: 800, y: 320 },
    data: {
      nodeType: 'sendEmail',
      label: 'Send Rejection Notice',
      sendEmailData: {
        label: 'Send Rejection Notice',
        to: 'hr-recruiting@company.com',
        subject: 'Onboarding Request Declined - {EmployeeName}',
        body: 'The onboarding request for {EmployeeName} was rejected by {Approval.Assignee}. Please review notes in HR Portal.',
        isHtml: false
      }
    }
  },
  {
    id: 'node-stage-itprovision',
    type: 'stage',
    position: { x: 1150, y: 110 },
    data: {
      nodeType: 'stage',
      label: 'IT & Hardware Provisioning Stage',
      stageData: {
        label: 'IT & Hardware Provisioning Stage',
        stageName: 'IT & Hardware Provisioning Stage',
        description: 'Multi-step provisioning sub-process for corporate email, VPN credentials, and hardware setup.',
        stageColor: '#6366F1',
        subWorkflow: {
          nodes: [
            {
              id: 'stage-step-trigger',
              type: 'trigger',
              position: { x: 100, y: 180 },
              data: {
                nodeType: 'trigger',
                label: 'Stage Initiated',
                triggerData: {
                  label: 'Stage Trigger',
                  triggerType: 'form',
                  eventName: 'Provisioning_Started',
                  variables: []
                }
              }
            },
            {
              id: 'stage-step-approval',
              type: 'approval',
              position: { x: 420, y: 160 },
              data: {
                nodeType: 'approval',
                label: 'Security Admin Approval',
                approvalData: {
                  label: 'Security Admin Approval',
                  assignmentType: 'user',
                  assignee: 'security.admin@company.com',
                  outcomes: [
                    { id: 'approve', label: 'Grant Credentials', color: '#16a34a' },
                    { id: 'reject', label: 'Deny Provisioning', color: '#dc2626' }
                  ]
                }
              }
            },
            {
              id: 'stage-step-email',
              type: 'sendEmail',
              position: { x: 780, y: 160 },
              data: {
                nodeType: 'sendEmail',
                label: 'Email VPN Keys',
                sendEmailData: {
                  label: 'Email VPN Keys',
                  to: '{Employee.Email}',
                  subject: 'Your VPN & System Credentials',
                  body: 'Welcome! Your corporate credentials and VPN profiles are ready.',
                  isHtml: false
                }
              }
            },
            {
              id: 'stage-step-end',
              type: 'end',
              position: { x: 1120, y: 180 },
              data: {
                nodeType: 'end',
                label: 'Provisioning Complete',
                endData: {
                  label: 'Provisioning Complete',
                  status: 'completed',
                  message: 'All IT provisioning tasks finished successfully.'
                }
              }
            }
          ],
          edges: [
            {
              id: 'sub-edge-1',
              source: 'stage-step-trigger',
              target: 'stage-step-approval',
              animated: true,
              style: { stroke: '#6366f1', strokeWidth: 2 }
            },
            {
              id: 'sub-edge-2',
              source: 'stage-step-approval',
              sourceHandle: 'approve',
              target: 'stage-step-email',
              label: 'Grant Credentials',
              animated: true,
              style: { stroke: '#16a34a', strokeWidth: 2 }
            },
            {
              id: 'sub-edge-3',
              source: 'stage-step-email',
              target: 'stage-step-end',
              animated: true,
              style: { stroke: '#64748b', strokeWidth: 2 }
            }
          ]
        }
      }
    }
  },
  {
    id: 'node-end-success',
    type: 'end',
    position: { x: 1560, y: 140 },
    data: {
      nodeType: 'end',
      label: 'Workflow Completed',
      endData: {
        label: 'Workflow Completed',
        status: 'completed',
        message: 'Onboarding workflow executed successfully.'
      }
    }
  },
  {
    id: 'node-end-rejected',
    type: 'end',
    position: { x: 1150, y: 340 },
    data: {
      nodeType: 'end',
      label: 'Workflow Terminated',
      endData: {
        label: 'Workflow Terminated',
        status: 'rejected',
        message: 'Process terminated due to rejection or request for info.'
      }
    }
  }
];

export const INITIAL_EDGES: Edge[] = [
  {
    id: 'edge-start-approval',
    source: 'node-start',
    target: 'node-approval-manager',
    animated: true,
    style: { stroke: '#0284c7', strokeWidth: 2 }
  },
  {
    id: 'edge-approve-email',
    source: 'node-approval-manager',
    sourceHandle: 'outcome-approve',
    target: 'node-email-welcome',
    label: 'Approve',
    animated: true,
    style: { stroke: '#16a34a', strokeWidth: 2 }
  },
  {
    id: 'edge-reject-email',
    source: 'node-approval-manager',
    sourceHandle: 'outcome-reject',
    target: 'node-email-reject',
    label: 'Reject',
    animated: true,
    style: { stroke: '#dc2626', strokeWidth: 2 }
  },
  {
    id: 'edge-info-reject-merge',
    source: 'node-approval-manager',
    sourceHandle: 'outcome-info',
    target: 'node-email-reject',
    label: 'Request Info',
    animated: true,
    style: { stroke: '#d97706', strokeWidth: 2 }
  },
  {
    id: 'edge-welcome-stage',
    source: 'node-email-welcome',
    target: 'node-stage-itprovision',
    animated: true,
    style: { stroke: '#6366f1', strokeWidth: 2 }
  },
  {
    id: 'edge-stage-end',
    source: 'node-stage-itprovision',
    sourceHandle: 'stage-complete',
    target: 'node-end-success',
    label: 'Stage Complete',
    animated: true,
    style: { stroke: '#16a34a', strokeWidth: 2 }
  },
  {
    id: 'edge-reject-end',
    source: 'node-email-reject',
    target: 'node-end-rejected',
    animated: true,
    style: { stroke: '#64748b', strokeWidth: 2 }
  }
];
