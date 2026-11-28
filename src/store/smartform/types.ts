import type { StateCreator } from 'zustand';
import type {
  SmartFormDefinition,
  SmartFormField,
  SmartFormSubmission,
  SmartFormVersionSummary,
  SmartFormVersionDetail,
  FormAttachmentValue,
  FormRule
} from '../../types/smartform';
import type { SmartObjectEntity } from '../../types/workflow';

export interface FieldsSlice {
  forms: SmartFormDefinition[];
  selectedFormId: string;
  selectedFieldId: string | null;
  isLoading: boolean;

  syncForms: () => Promise<void>;
  selectForm: (formId: string) => void;
  selectField: (fieldId: string | null) => void;
  createForm: (
    partial: Pick<
      SmartFormDefinition,
      'name' | 'title' | 'description' | 'category' | 'linkedSmartObjectId' | 'linkedWorkflowKey'
    >
  ) => Promise<SmartFormDefinition>;
  saveForm: (form: SmartFormDefinition) => Promise<void>;
  deleteForm: (formId: string) => Promise<void>;
  generateFromSmartObject: (
    smartObject: SmartObjectEntity,
    linkedWorkflowKey?: string
  ) => Promise<SmartFormDefinition>;

  addFieldToActiveForm: (field: SmartFormField) => void;
  updateFieldInActiveForm: (fieldId: string, updates: Partial<SmartFormField>) => void;
  removeFieldFromActiveForm: (fieldId: string) => void;
  moveFieldInActiveForm: (fromIndex: number, toIndex: number) => void;
  updateActiveFormMeta: (updates: Partial<SmartFormDefinition>) => void;
}

export interface RulesSlice {
  addRuleToActiveForm: (rule: FormRule) => void;
  updateRuleInActiveForm: (ruleId: string, updates: Partial<FormRule>) => void;
  removeRuleFromActiveForm: (ruleId: string) => void;
}

export interface VersionsSlice {
  selectedVersionId: string | null;
  versionsByForm: Record<string, SmartFormVersionSummary[]>;
  versionDetails: Record<string, SmartFormVersionDetail>;

  selectVersion: (versionId: string | null) => void;
  fetchFormVersions: (formId: string) => Promise<SmartFormVersionSummary[]>;
  fetchFormVersion: (formId: string, versionId: string) => Promise<SmartFormVersionDetail | null>;
  publishFormVersion: (formId: string) => Promise<SmartFormDefinition>;
}

export interface SubmissionsSlice {
  submissions: Record<string, SmartFormSubmission[]>;
  mySubmissions: SmartFormSubmission[];

  uploadAttachment: (file: File) => Promise<FormAttachmentValue>;
  downloadAttachment: (attachment: FormAttachmentValue) => Promise<void>;
  fetchMySubmissions: () => Promise<SmartFormSubmission[]>;
  saveDraft: (formId: string, data: Record<string, unknown>, draftId?: string) => Promise<SmartFormSubmission>;
  submitForm: (
    formId: string,
    data: Record<string, unknown>,
    idempotencyKey?: string,
    draftId?: string
  ) => Promise<SmartFormSubmission>;
}

export type SmartFormStoreState = FieldsSlice & RulesSlice & VersionsSlice & SubmissionsSlice;

export type SmartFormSliceCreator<T> = StateCreator<SmartFormStoreState, [], [], T>;
