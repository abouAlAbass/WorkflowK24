import type {
  SmartFormDefinition,
  SmartFormVersionSummary,
  SmartFormVersionDetail
} from '../../types/smartform';
import { repositoryManager } from '../../services/repositoryManager';
import type { VersionsSlice, SmartFormSliceCreator } from './types';
import { loadDemoForms, saveDemoForms, getApiConfig, buildInitialDemoVersions } from './initialForms';

const initialVersionState = buildInitialDemoVersions(loadDemoForms());

export const createVersionsSlice: SmartFormSliceCreator<VersionsSlice> = (set, get) => ({
  selectedVersionId: null,
  versionsByForm: initialVersionState.versionsByForm,
  versionDetails: initialVersionState.versionDetails,

  selectVersion: (versionId) => {
    const { selectedFormId } = get();
    set({ selectedVersionId: versionId });
    if (versionId && selectedFormId) {
      void get().fetchFormVersion(selectedFormId, versionId);
    }
  },

  fetchFormVersions: async (formId) => {
    if (!formId) return [];
    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      try {
        const res = await fetch(`${baseUrl}/smartforms/${encodeURIComponent(formId)}/versions`, { headers });
        if (res.ok) {
          const list: SmartFormVersionSummary[] = await res.json();
          set((s) => ({ versionsByForm: { ...s.versionsByForm, [formId]: list } }));
          return list;
        }
      } catch {
        // fallback to local cache
      }
    }

    const existing = get().versionsByForm[formId];
    if (existing && existing.length > 0) return existing;

    const form = get().forms.find((f) => f.id === formId);
    if (!form) return [];

    const versionId =
      form.latestVersionId || form.activePublishedVersionId || `sfv-${form.id}-v${form.latestVersionNumber || 1}`;
    const status = form.latestVersionStatus || (form.status === 'Published' ? 'Published' : 'Draft');
    const summary: SmartFormVersionDetail = {
      id: versionId,
      smartFormId: form.id,
      versionNumber: form.latestVersionNumber || 1,
      status,
      fields: form.draftFields ?? form.fields,
      publishedAt: status === 'Published' ? form.updatedAt : null,
      publishedBy: status === 'Published' ? 'system' : null,
      createdAt: form.updatedAt
    };
    set((s) => ({
      versionsByForm: { ...s.versionsByForm, [formId]: [summary] },
      versionDetails: { ...s.versionDetails, [`${formId}:${versionId}`]: summary }
    }));
    return [summary];
  },

  fetchFormVersion: async (formId, versionId) => {
    if (!formId || !versionId) return null;
    const cacheKey = `${formId}:${versionId}`;
    const cached = get().versionDetails[cacheKey];
    if (cached && cached.status !== 'Draft') {
      return cached;
    }

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      try {
        const res = await fetch(
          `${baseUrl}/smartforms/${encodeURIComponent(formId)}/versions/${encodeURIComponent(versionId)}`,
          { headers }
        );
        if (res.ok) {
          const detail: SmartFormVersionDetail = await res.json();
          set((s) => ({ versionDetails: { ...s.versionDetails, [cacheKey]: detail } }));
          return detail;
        }
      } catch {
        // fallback to cache
      }
    }

    return cached ?? null;
  },

  publishFormVersion: async (formId) => {
    const current = get().forms.find((f) => f.id === formId);
    if (!current) {
      throw new Error(`Form '${formId}' not found.`);
    }

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      const res = await fetch(`${baseUrl}/smartforms/${encodeURIComponent(formId)}/publish`, {
        method: 'POST',
        headers
      });
      if (!res.ok) {
        const errBody = await res.text();
        let message = `Failed to publish form (${res.status}).`;
        try {
          const parsed = JSON.parse(errBody);
          if (parsed?.error) message = parsed.error;
        } catch {
          if (errBody) message = errBody;
        }
        throw new Error(message);
      }
      const published: SmartFormDefinition = await res.json();
      set((s) => ({
        forms: s.forms.map((f) => (f.id === formId ? published : f)),
        selectedVersionId: null
      }));
      await get().fetchFormVersions(formId);
      return published;
    }

    const now = new Date().toISOString();
    const existingVersions = get().versionsByForm[formId] || [];
    const nextVersionNumber = current.latestVersionNumber || 1;
    const activeDraft = existingVersions.find((v) => v.status === 'Draft');
    const publishedVersionId = activeDraft?.id || `sfv-${formId}-v${nextVersionNumber}`;
    const publishedFields = current.draftFields ?? current.fields;

    const updatedVersions: SmartFormVersionSummary[] = existingVersions.map((v) => {
      if (v.id === publishedVersionId) {
        return { ...v, status: 'Published', publishedAt: now, publishedBy: 'designer@enterprise.internal' };
      }
      if (v.status === 'Published') {
        return { ...v, status: 'Archived' };
      }
      return v;
    });

    if (!updatedVersions.some((v) => v.id === publishedVersionId)) {
      updatedVersions.unshift({
        id: publishedVersionId,
        smartFormId: formId,
        versionNumber: nextVersionNumber,
        status: 'Published',
        publishedAt: now,
        publishedBy: 'designer@enterprise.internal',
        createdAt: now
      });
    }

    const publishedDetail: SmartFormVersionDetail = {
      id: publishedVersionId,
      smartFormId: formId,
      versionNumber: nextVersionNumber,
      status: 'Published',
      fields: publishedFields,
      publishedAt: now,
      publishedBy: 'designer@enterprise.internal',
      createdAt: activeDraft?.createdAt || now
    };

    const publishedForm: SmartFormDefinition = {
      ...current,
      status: 'Published',
      fields: publishedFields,
      draftFields: null,
      activePublishedVersionId: publishedVersionId,
      latestVersionId: publishedVersionId,
      latestVersionNumber: nextVersionNumber,
      latestVersionStatus: 'Published',
      hasUnpublishedDraft: false,
      version: (current.version || 1) + 1,
      updatedAt: now
    };

    const updatedForms = get().forms.map((f) => (f.id === formId ? publishedForm : f));
    saveDemoForms(updatedForms);
    set((s) => ({
      forms: updatedForms,
      selectedVersionId: null,
      versionsByForm: { ...s.versionsByForm, [formId]: updatedVersions },
      versionDetails: { ...s.versionDetails, [`${formId}:${publishedVersionId}`]: publishedDetail }
    }));
    return publishedForm;
  }
});
