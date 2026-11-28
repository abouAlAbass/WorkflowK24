import type { SmartFormDefinition, SmartFormVersionDetail } from '../../types/smartform';
import { repositoryManager } from '../../services/repositoryManager';
import { analyzeFormRuleGraph } from '../../utils/jsonLogicEngine';
import type { FieldsSlice, SmartFormSliceCreator } from './types';
import { loadDemoForms, saveDemoForms, getApiConfig } from './initialForms';
import { markFormFieldsDraft, buildGeneratedSmartForm, saveFormToRemoteApi } from './formHelpers';

const initialForms = loadDemoForms();

export const createFieldsSlice: SmartFormSliceCreator<FieldsSlice> = (set, get) => ({
  forms: initialForms,
  selectedFormId: initialForms[0]?.id || '',
  selectedFieldId: initialForms[0]?.fields[0]?.id || null,
  isLoading: false,

  syncForms: async () => {
    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      set({ isLoading: true });
      try {
        const res = await fetch(`${baseUrl}/smartforms`, { headers });
        if (res.ok) {
          const remoteForms: SmartFormDefinition[] = await res.json();
          if (Array.isArray(remoteForms) && remoteForms.length > 0) {
            set((state) => ({
              forms: remoteForms,
              selectedFormId: remoteForms.some((f) => f.id === state.selectedFormId)
                ? state.selectedFormId
                : remoteForms[0].id,
              isLoading: false
            }));
            return;
          }
        }
      } catch {
        // Fallback to local
      }
      set({ isLoading: false });
    } else {
      const demo = loadDemoForms();
      set((state) => ({
        forms: demo,
        selectedFormId: demo.some((f) => f.id === state.selectedFormId)
          ? state.selectedFormId
          : (demo[0]?.id || '')
      }));
    }
  },

  selectForm: (formId) => {
    const target = get().forms.find((f) => f.id === formId);
    set({
      selectedFormId: formId,
      selectedFieldId: target?.fields[0]?.id || null,
      selectedVersionId: null
    });
    void get().fetchFormVersions(formId);
  },

  selectField: (fieldId) => set({ selectedFieldId: fieldId }),

  createForm: async (partial) => {
    const now = new Date().toISOString();
    const formId = `form-${Date.now().toString(36)}`;
    const draftVersionId = `sfv-${formId}-v1`;
    const newForm: SmartFormDefinition = {
      id: formId,
      name: partial.name.replace(/\s+/g, ''),
      title: partial.title || partial.name,
      description: partial.description || '',
      category: partial.category || 'General',
      linkedSmartObjectId: partial.linkedSmartObjectId || null,
      linkedWorkflowKey: partial.linkedWorkflowKey || null,
      status: 'Draft',
      submissionsCount: 0,
      updatedAt: now,
      version: 1,
      activePublishedVersionId: null,
      latestVersionNumber: 1,
      latestVersionId: draftVersionId,
      latestVersionStatus: 'Draft',
      hasUnpublishedDraft: true,
      fields: [
        {
          id: `fld-${Date.now()}`,
          name: 'RequesterNotes',
          label: 'Request Summary',
          type: 'text',
          required: true,
          readOnly: false,
          width: 'full',
          placeholder: 'Enter summary...'
        }
      ]
    };

    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      try {
        const res = await fetch(`${baseUrl}/smartforms`, {
          method: 'POST',
          headers,
          body: JSON.stringify(newForm)
        });
        if (res.ok) {
          const created: SmartFormDefinition = await res.json();
          set((s) => ({
            forms: [created, ...s.forms],
            selectedFormId: created.id,
            selectedFieldId: created.fields[0]?.id || null,
            selectedVersionId: null
          }));
          void get().fetchFormVersions(created.id);
          return created;
        }
      } catch {
        // fallback below
      }
    }

    const v1Detail: SmartFormVersionDetail = {
      id: draftVersionId,
      smartFormId: formId,
      versionNumber: 1,
      status: 'Draft',
      fields: newForm.fields,
      publishedAt: null,
      publishedBy: null,
      createdAt: now
    };

    const updated = [newForm, ...get().forms];
    saveDemoForms(updated);
    set((s) => ({
      forms: updated,
      selectedFormId: newForm.id,
      selectedFieldId: newForm.fields[0]?.id || null,
      selectedVersionId: null,
      versionsByForm: { ...s.versionsByForm, [formId]: [v1Detail] },
      versionDetails: { ...s.versionDetails, [`${formId}:${draftVersionId}`]: v1Detail }
    }));
    return newForm;
  },

  saveForm: async (form) => {
    let stamped: SmartFormDefinition = { ...form, updatedAt: new Date().toISOString() };
    if (repositoryManager.getMode() === 'connected') {
      stamped = await saveFormToRemoteApi(stamped);
      void get().fetchFormVersions(stamped.id);
    } else {
      const graph = analyzeFormRuleGraph(stamped.fields, stamped.rules);
      if (graph.hasCycle) {
        throw new Error(
          `CYCLIC_FORM_RULE: Circular dependency detected in form rules (${graph.cyclePath.join(' -> ')}).`
        );
      }

      const existingVersions = get().versionsByForm[stamped.id] || [];
      const existingDraft = existingVersions.find((v) => v.status === 'Draft');
      if (existingDraft) {
        const updatedDetail: SmartFormVersionDetail = {
          ...existingDraft,
          fields: stamped.fields,
          rules: stamped.rules
        };
        set((s) => ({
          versionDetails: { ...s.versionDetails, [`${stamped.id}:${existingDraft.id}`]: updatedDetail }
        }));
      } else {
        const nextNum = (stamped.latestVersionNumber || 1) + 1;
        const nextId = `sfv-${stamped.id}-v${nextNum}`;
        const newDraft: SmartFormVersionDetail = {
          id: nextId,
          smartFormId: stamped.id,
          versionNumber: nextNum,
          status: 'Draft',
          fields: stamped.fields,
          rules: stamped.rules,
          publishedAt: null,
          publishedBy: null,
          createdAt: stamped.updatedAt
        };
        stamped = {
          ...stamped,
          latestVersionNumber: nextNum,
          latestVersionId: nextId,
          latestVersionStatus: 'Draft',
          hasUnpublishedDraft: true,
          draftFields: stamped.fields,
          draftRules: stamped.rules ?? [],
          version: (stamped.version || 1) + 1
        };
        set((s) => ({
          versionsByForm: { ...s.versionsByForm, [stamped.id]: [newDraft, ...existingVersions] },
          versionDetails: { ...s.versionDetails, [`${stamped.id}:${nextId}`]: newDraft }
        }));
      }
    }

    const updated = get().forms.map((f) => (f.id === stamped.id ? stamped : f));
    saveDemoForms(updated);
    set({ forms: updated });
  },

  deleteForm: async (formId) => {
    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      try {
        await fetch(`${baseUrl}/smartforms/${encodeURIComponent(formId)}`, { method: 'DELETE', headers });
      } catch {
        // ignore
      }
    }

    const remaining = get().forms.filter((f) => f.id !== formId);
    saveDemoForms(remaining);
    set({
      forms: remaining,
      selectedFormId: remaining[0]?.id || '',
      selectedFieldId: remaining[0]?.fields[0]?.id || null
    });
  },

  generateFromSmartObject: async (smartObject, linkedWorkflowKey) => {
    if (repositoryManager.getMode() === 'connected') {
      const { baseUrl, headers } = getApiConfig();
      try {
        const q = linkedWorkflowKey ? `?workflowKey=${encodeURIComponent(linkedWorkflowKey)}` : '';
        const res = await fetch(`${baseUrl}/smartforms/generate/${encodeURIComponent(smartObject.id)}${q}`, {
          method: 'POST',
          headers
        });
        if (res.ok) {
          const generated: SmartFormDefinition = await res.json();
          set((s) => ({
            forms: [generated, ...s.forms.filter((f) => f.id !== generated.id)],
            selectedFormId: generated.id,
            selectedFieldId: generated.fields[0]?.id || null
          }));
          return generated;
        }
      } catch {
        // client-side fallback below
      }
    }

    const generatedForm = buildGeneratedSmartForm(smartObject, linkedWorkflowKey);
    const nextForms = [generatedForm, ...get().forms.filter((f) => f.id !== generatedForm.id)];
    saveDemoForms(nextForms);
    set({
      forms: nextForms,
      selectedFormId: generatedForm.id,
      selectedFieldId: generatedForm.fields[0]?.id || null
    });
    return generatedForm;
  },

  addFieldToActiveForm: (field) => {
    const { selectedFormId, forms } = get();
    const updated = forms.map((f) => (f.id === selectedFormId ? markFormFieldsDraft(f, [...f.fields, field]) : f));
    saveDemoForms(updated);
    set({ forms: updated, selectedFieldId: field.id });
  },

  updateFieldInActiveForm: (fieldId, updates) => {
    const { selectedFormId, forms } = get();
    const updated = forms.map((f) =>
      f.id === selectedFormId
        ? markFormFieldsDraft(
            f,
            f.fields.map((fld) => (fld.id === fieldId ? { ...fld, ...updates } : fld))
          )
        : f
    );
    saveDemoForms(updated);
    set({ forms: updated });
  },

  removeFieldFromActiveForm: (fieldId) => {
    const { selectedFormId, forms, selectedFieldId } = get();
    const updated = forms.map((f) =>
      f.id === selectedFormId
        ? markFormFieldsDraft(
            f,
            f.fields.filter((fld) => fld.id !== fieldId)
          )
        : f
    );
    saveDemoForms(updated);
    const active = updated.find((f) => f.id === selectedFormId);
    set({
      forms: updated,
      selectedFieldId: selectedFieldId === fieldId ? (active?.fields[0]?.id || null) : selectedFieldId
    });
  },

  moveFieldInActiveForm: (fromIndex, toIndex) => {
    const { selectedFormId, forms } = get();
    const active = forms.find((f) => f.id === selectedFormId);
    if (!active || toIndex < 0 || toIndex >= active.fields.length) return;

    const nextFields = [...active.fields];
    const [moved] = nextFields.splice(fromIndex, 1);
    nextFields.splice(toIndex, 0, moved);

    const updated = forms.map((f) =>
      f.id === selectedFormId ? { ...f, fields: nextFields, updatedAt: new Date().toISOString() } : f
    );
    saveDemoForms(updated);
    set({ forms: updated });
  },

  updateActiveFormMeta: (updates) => {
    const { selectedFormId, forms } = get();
    const updated = forms.map((f) =>
      f.id === selectedFormId ? { ...f, ...updates, updatedAt: new Date().toISOString() } : f
    );
    saveDemoForms(updated);
    set({ forms: updated });
  }
});
