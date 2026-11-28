import type {
  SmartFormDefinition,
  SmartFormVersionSummary,
  SmartFormVersionDetail
} from '../../types/smartform';
import { getWorkflowRepository } from '../../services/repositoryManager';

export const DEMO_FORMS_KEY = 'tamam_smartforms_v1';
export const DEMO_SUBMISSIONS_KEY = 'tamam_smartform_submissions_v1';

export const INITIAL_SMART_FORMS: SmartFormDefinition[] = [
  {
    id: 'form-purchase-req',
    name: 'PurchaseRequisitionForm',
    title: 'Executive Purchase Requisition',
    description:
      'Procurement request form bound to PurchaseRequest SmartObject with conditional ROI justification, repeatable line items, and vendor quote PDF upload.',
    category: 'Finance',
    linkedSmartObjectId: 'so-expense',
    linkedWorkflowKey: 'expense',
    status: 'Published',
    submissionsCount: 2,
    updatedAt: new Date().toISOString(),
    version: 1,
    activePublishedVersionId: 'sfv-purchase-v1',
    latestVersionNumber: 1,
    latestVersionId: 'sfv-purchase-v1',
    latestVersionStatus: 'Published',
    hasUnpublishedDraft: false,
    fields: [
      {
        id: 'sec-1',
        name: 'VendorSection',
        label: 'Vendor & Cost Center Information',
        type: 'section',
        required: false,
        readOnly: false,
        width: 'full',
        helpText: 'Specify supplier details and target budget department.'
      },
      {
        id: 'fld-vendor',
        name: 'VendorName',
        label: 'Vendor Name',
        type: 'text',
        required: true,
        readOnly: false,
        width: 'half',
        placeholder: 'e.g. Dell Technologies'
      },
      {
        id: 'fld-dept',
        name: 'Department',
        label: 'Cost Center Department',
        type: 'select',
        required: true,
        readOnly: false,
        width: 'half',
        options: ['Engineering', 'Finance', 'IT Security', 'Operations', 'HR']
      },
      {
        id: 'fld-amount',
        name: 'Amount',
        label: 'Total Purchase Amount ($)',
        type: 'currency',
        required: true,
        readOnly: false,
        width: 'half',
        defaultValue: '4500'
      },
      {
        id: 'fld-date',
        name: 'NeededByDate',
        label: 'Required Delivery Date',
        type: 'date',
        required: true,
        readOnly: false,
        width: 'half'
      },
      {
        id: 'fld-exec-just',
        name: 'ExecutiveJustification',
        label: 'VP Executive Justification (Required when Amount > $5,000)',
        type: 'textarea',
        required: false,
        readOnly: false,
        width: 'full',
        placeholder: 'Provide business ROI and executive sponsorship details...',
        visibilityRule: {
          field: 'Amount',
          operator: 'greater_than',
          value: '5000'
        }
      },
      {
        id: 'fld-items',
        name: 'LineItems',
        label: 'Purchase Line Items',
        type: 'repeater',
        required: false,
        readOnly: false,
        width: 'full',
        repeaterColumns: [
          { name: 'Item', label: 'Item Description', type: 'text', required: true },
          { name: 'Qty', label: 'Quantity', type: 'number', required: true },
          { name: 'UnitPrice', label: 'Unit Price ($)', type: 'number', required: true }
        ]
      },
      {
        id: 'fld-quote',
        name: 'VendorQuote',
        label: 'Official Vendor Quote (PDF / Image)',
        type: 'file',
        required: false,
        readOnly: false,
        width: 'full',
        helpText: 'Attach PDF quote or invoice up to 10 MB.'
      }
    ]
  },
  {
    id: 'form-onboarding',
    name: 'EmployeeOnboardingForm',
    title: 'New Employee Onboarding Form',
    description: 'HR requisition form linked to Employee SmartObject and Employee Onboarding Workflow.',
    category: 'HR',
    linkedSmartObjectId: 'so-employee',
    linkedWorkflowKey: 'onboarding',
    status: 'Published',
    submissionsCount: 1,
    updatedAt: new Date().toISOString(),
    version: 1,
    activePublishedVersionId: 'sfv-onboarding-v1',
    latestVersionNumber: 1,
    latestVersionId: 'sfv-onboarding-v1',
    latestVersionStatus: 'Published',
    hasUnpublishedDraft: false,
    fields: [
      {
        id: 'onb-name',
        name: 'FullName',
        label: 'Employee Full Name',
        type: 'text',
        required: true,
        readOnly: false,
        width: 'half',
        placeholder: 'e.g. Sofiane Haddad'
      },
      {
        id: 'onb-dept',
        name: 'Department',
        label: 'Target Department',
        type: 'select',
        required: true,
        readOnly: false,
        width: 'half',
        options: ['Engineering', 'Finance', 'Operations', 'IT', 'Legal', 'HR']
      },
      {
        id: 'onb-salary',
        name: 'Salary',
        label: 'Annual Compensation ($)',
        type: 'currency',
        required: true,
        readOnly: false,
        width: 'half',
        defaultValue: '95000'
      },
      {
        id: 'onb-date',
        name: 'HireDate',
        label: 'Start Date',
        type: 'date',
        required: true,
        readOnly: false,
        width: 'half'
      },
      {
        id: 'onb-remote',
        name: 'RequiresVpnHardware',
        label: 'Provision Remote VPN & Encrypted Laptop',
        type: 'checkbox',
        required: false,
        readOnly: false,
        width: 'full',
        defaultValue: 'true'
      }
    ]
  }
];

export function loadDemoForms(): SmartFormDefinition[] {
  try {
    const raw = localStorage.getItem(DEMO_FORMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return INITIAL_SMART_FORMS;
}

export function saveDemoForms(forms: SmartFormDefinition[]): void {
  try {
    localStorage.setItem(DEMO_FORMS_KEY, JSON.stringify(forms));
  } catch {
    // ignore
  }
}

export function getApiConfig() {
  const baseUrl = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:5000/api';
  const session = getWorkflowRepository().getAuthSession();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (session?.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
  }
  return { baseUrl, headers, session };
}

/** Generates a fresh Idempotency-Key (UUID v4) for one logical submission attempt. */
export function generateIdempotencyKey(): string {
  const c = (globalThis as { crypto?: Crypto }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `idem-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function formatHumanLabel(identifier: string): string {
  if (!identifier) return 'Field';
  return identifier
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (s) => s.toUpperCase());
}

export function buildInitialDemoVersions(forms: SmartFormDefinition[]): {
  versionsByForm: Record<string, SmartFormVersionSummary[]>;
  versionDetails: Record<string, SmartFormVersionDetail>;
} {
  const versionsByForm: Record<string, SmartFormVersionSummary[]> = {};
  const versionDetails: Record<string, SmartFormVersionDetail> = {};
  for (const f of forms) {
    const versionId = f.latestVersionId || f.activePublishedVersionId || `sfv-${f.id}-v1`;
    const versionNumber = f.latestVersionNumber || 1;
    const status = f.latestVersionStatus || (f.status === 'Published' ? 'Published' : 'Draft');
    const detail: SmartFormVersionDetail = {
      id: versionId,
      smartFormId: f.id,
      versionNumber,
      status,
      fields: f.fields,
      publishedAt: status === 'Published' ? f.updatedAt : null,
      publishedBy: status === 'Published' ? 'system' : null,
      createdAt: f.updatedAt
    };
    versionsByForm[f.id] = [detail];
    versionDetails[`${f.id}:${versionId}`] = detail;
  }
  return { versionsByForm, versionDetails };
}
