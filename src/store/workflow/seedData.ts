import type {
  WorkflowInstance,
  ActionItemTask,
  SmartObjectEntity,
  SmartObjectRecord,
  UserRecord,
  SavedWorkflowRecord
} from '../../types/workflow';

export const STORAGE_KEY = 'tamam_saved_workflows';

export const INITIAL_INSTANCES: WorkflowInstance[] = [
  {
    id: 'INST-9021',
    workflowName: 'Employee Onboarding Process',
    templateKey: 'onboarding',
    requester: 'Adel Sebti',
    requesterAvatar: '/avatars/user-2.svg',
    startedAt: '10 mins ago',
    currentStep: 'Department Head Approval',
    progress: 50,
    status: 'RUNNING',
    duration: '10m 14s',
    department: 'Engineering'
  },
  {
    id: 'INST-9020',
    workflowName: 'Executive Purchase Request ($4,500)',
    templateKey: 'expense',
    requester: 'Karim Khmissi',
    requesterAvatar: '/avatars/user-3.svg',
    startedAt: '45 mins ago',
    currentStep: 'VP Finance Sign-Off',
    progress: 75,
    status: 'PENDING',
    duration: '45m 02s',
    department: 'Finance'
  },
  {
    id: 'INST-9019',
    workflowName: 'VPN & Server Admin Access',
    templateKey: 'itAccess',
    requester: 'Yacine Benali',
    requesterAvatar: '/avatars/user-1.svg',
    startedAt: '2 hours ago',
    currentStep: 'AD Provisioning Script',
    progress: 100,
    status: 'COMPLETED',
    duration: '1h 42m',
    department: 'IT Security'
  },
  {
    id: 'INST-9018',
    workflowName: 'Emergency System Maintenance',
    templateKey: 'custom',
    requester: 'DevOps Automated Webhook',
    requesterAvatar: '/avatars/user-4.svg',
    startedAt: '3 hours ago',
    currentStep: 'Database Backup Verification',
    progress: 30,
    status: 'FAILED',
    duration: '12m 45s',
    department: 'Infrastructure'
  },
  {
    id: 'INST-9017',
    workflowName: 'Quarterly Audit Review Approval',
    templateKey: 'onboarding',
    requester: 'Rachid Boudiaf',
    requesterAvatar: '/avatars/user-5.svg',
    startedAt: '5 hours ago',
    currentStep: 'Compliance Review',
    progress: 60,
    status: 'RUNNING',
    duration: '4h 12m',
    department: 'Legal'
  }
];

export const INITIAL_ACTION_TASKS: ActionItemTask[] = [
  {
    id: 'TASK-101',
    instanceId: 'INST-9021',
    title: 'Approve Senior Developer Hire (Sofiane Haddad)',
    workflowName: 'Employee Onboarding Process',
    requester: 'Adel Sebti',
    requesterAvatar: '/avatars/user-2.svg',
    department: 'Engineering',
    requestedAt: '2026-08-08T14:30:00Z',
    dueDate: 'Today at 5:00 PM',
    status: 'PENDING',
    priority: 'High',
    amount: '$120,000 / yr',
    description: 'New hire requisition for Senior Full Stack Developer position in Core Platform Team.',
    outcomes: [
      { id: 'approve', label: 'Approve Hire', color: '#059669' },
      { id: 'reject', label: 'Reject', color: '#DC2626' },
      { id: 'info', label: 'Request Revision', color: '#D97706' }
    ],
    formId: 'form-onboarding',
    formMode: 'readonly',
    formData: {
      FullName: 'Sofiane Haddad',
      Department: 'Engineering',
      Salary: '120000',
      HireDate: '2026-09-01',
      RequiresVpnHardware: true
    }
  },
  {
    id: 'TASK-102',
    instanceId: 'INST-9020',
    title: 'Hardware Order: 5x MacBook Pro M3 Max',
    workflowName: 'Executive Purchase Request ($4,500)',
    requester: 'Karim Khmissi',
    requesterAvatar: '/avatars/user-3.svg',
    department: 'Finance',
    requestedAt: '2026-08-08T11:15:00Z',
    dueDate: 'Tomorrow at 12:00 PM',
    status: 'PENDING',
    priority: 'High',
    amount: '$17,495.00',
    description: 'Hardware refresh order for Q3 engineering leads and architects.',
    outcomes: [
      { id: 'approve', label: 'Approve PO', color: '#059669' },
      { id: 'reject', label: 'Reject PO', color: '#DC2626' }
    ],
    formId: 'form-purchase-req',
    formMode: 'editable',
    formData: {
      VendorName: 'Dell Technologies',
      Department: 'Finance',
      Amount: '17495',
      NeededByDate: '2026-09-15',
      ExecutiveJustification: 'Hardware refresh order for Q3 engineering leads and architects.'
    }
  },
  {
    id: 'TASK-103',
    instanceId: 'INST-9017',
    title: 'Elevated AWS Prod Read Access Request',
    workflowName: 'VPN & Server Admin Access',
    requester: 'Yacine Benali',
    requesterAvatar: '/avatars/user-1.svg',
    department: 'IT Security',
    requestedAt: '2026-08-08T09:00:00Z',
    dueDate: 'Aug 10, 2026',
    status: 'PENDING',
    priority: 'Medium',
    description: 'Temporary 48-hour access request to production CloudWatch metrics & log streams.',
    outcomes: [
      { id: 'approve', label: 'Grant Access', color: '#059669' },
      { id: 'reject', label: 'Deny', color: '#DC2626' }
    ],
    formId: null,
    formMode: 'readonly',
    formData: {}
  }
];

export const INITIAL_SMART_OBJECTS: SmartObjectEntity[] = [
  {
    id: 'so-employee',
    name: 'EmployeeRecord',
    displayName: 'Employee SmartObject',
    description: 'Core HR database entity for employees, departments, and titles.',
    category: 'HR',
    recordsCount: 5,
    fields: [
      { name: 'EmpID', type: 'GUID', isPrimaryKey: true, isRequired: true },
      { name: 'FullName', type: 'String', isRequired: true },
      { name: 'Department', type: 'String', isRequired: true },
      { name: 'Salary', type: 'Number' },
      { name: 'HireDate', type: 'DateTime' }
    ]
  },
  {
    id: 'so-expense',
    name: 'PurchaseRequest',
    displayName: 'Purchase Request SmartObject',
    description: 'Finance entity storing PO requisitions, vendors, and line items.',
    category: 'Finance',
    recordsCount: 3,
    fields: [
      { name: 'RequestID', type: 'GUID', isPrimaryKey: true, isRequired: true },
      { name: 'VendorName', type: 'String', isRequired: true },
      { name: 'TotalAmount', type: 'Number', isRequired: true },
      { name: 'CostCenter', type: 'String' },
      { name: 'CreatedDate', type: 'DateTime' }
    ]
  },
  {
    id: 'so-itaccess',
    name: 'ITAccessTicket',
    displayName: 'IT Access SmartObject',
    description: 'Security ticketing entity for Active Directory & cloud permissions.',
    category: 'IT',
    recordsCount: 3,
    fields: [
      { name: 'TicketID', type: 'GUID', isPrimaryKey: true, isRequired: true },
      { name: 'TargetSystem', type: 'String', isRequired: true },
      { name: 'AccessLevel', type: 'String', isRequired: true },
      { name: 'IsTemporary', type: 'Boolean' }
    ]
  }
];

export const INITIAL_SMART_OBJECT_DATA: Record<string, SmartObjectRecord[]> = {
  'so-employee': [
    { EmpID: 'EMP-001', FullName: 'Adel Sebti', Department: 'Engineering', Salary: 115000, HireDate: '2022-03-15' },
    { EmpID: 'EMP-002', FullName: 'Karim Khmissi', Department: 'Finance', Salary: 98000, HireDate: '2021-08-01' },
    { EmpID: 'EMP-003', FullName: 'Mohamed Fetni', Department: 'Operations', Salary: 105000, HireDate: '2020-01-10' },
    { EmpID: 'EMP-004', FullName: 'David Kim', Department: 'IT', Salary: 112000, HireDate: '2023-05-20' },
    { EmpID: 'EMP-005', FullName: 'Yacine Benali', Department: 'HR', Salary: 92000, HireDate: '2022-11-03' }
  ],
  'so-expense': [
    { RequestID: 'REQ-101', VendorName: 'Dell Technologies', TotalAmount: 4500, CostCenter: 'CC-ENG-01', CreatedDate: '2026-10-10' },
    { RequestID: 'REQ-102', VendorName: 'Amazon Web Services', TotalAmount: 12850, CostCenter: 'CC-OPS-03', CreatedDate: '2026-10-12' },
    { RequestID: 'REQ-103', VendorName: 'Office Depot Logistics', TotalAmount: 750, CostCenter: 'CC-HR-02', CreatedDate: '2026-10-15' }
  ],
  'so-itaccess': [
    { TicketID: 'TKT-881', TargetSystem: 'Active Directory Admin', AccessLevel: 'ReadWrite', IsTemporary: false },
    { TicketID: 'TKT-882', TargetSystem: 'AWS Cloud Console', AccessLevel: 'ReadOnly', IsTemporary: true },
    { TicketID: 'TKT-883', TargetSystem: 'Production SQL Database', AccessLevel: 'Admin', IsTemporary: true }
  ]
};

export const INITIAL_USERS: UserRecord[] = [
  {
    id: 'usr-1',
    name: 'Mohamed Fetni',
    email: 'mohamed.fetni@enterprise.com',
    role: 'BPM Administrator',
    group: 'Global Admin Group',
    status: 'Active',
    avatarUrl: '/avatars/user-1.svg'
  },
  {
    id: 'usr-2',
    name: 'Adel Sebti',
    email: 'adel.sebti@enterprise.com',
    role: 'Process Manager',
    group: 'HR Managers',
    status: 'Active',
    avatarUrl: '/avatars/user-2.svg'
  },
  {
    id: 'usr-3',
    name: 'Karim Khmissi',
    email: 'karim.khmissi@enterprise.com',
    role: 'Workflow Developer',
    group: 'Finance Operations',
    status: 'Active',
    avatarUrl: '/avatars/user-3.svg'
  }
];

export const getInitialSavedWorkflows = (): SavedWorkflowRecord[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Failed to parse saved workflows from storage:', err);
    return [];
  }
};
