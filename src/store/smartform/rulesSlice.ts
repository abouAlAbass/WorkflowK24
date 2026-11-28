import type { FormRule, SmartFormDefinition } from '../../types/smartform';
import type { RulesSlice, SmartFormSliceCreator } from './types';
import { saveDemoForms } from './initialForms';

function markFormRulesDraft(form: SmartFormDefinition, nextRules: FormRule[]): SmartFormDefinition {
  const alreadyDraft = form.hasUnpublishedDraft || form.latestVersionStatus === 'Draft';
  const nextNum = alreadyDraft ? (form.latestVersionNumber || 1) : (form.latestVersionNumber || 1) + 1;
  return {
    ...form,
    rules: nextRules,
    draftRules: nextRules,
    latestVersionNumber: nextNum,
    latestVersionStatus: 'Draft' as const,
    hasUnpublishedDraft: true,
    updatedAt: new Date().toISOString()
  };
}

export const createRulesSlice: SmartFormSliceCreator<RulesSlice> = (set, get) => ({
  addRuleToActiveForm: (rule) => {
    const { selectedFormId, forms } = get();
    const updated = forms.map((f) =>
      f.id === selectedFormId ? markFormRulesDraft(f, [...(f.rules || []), rule]) : f
    );
    saveDemoForms(updated);
    set({ forms: updated });
  },

  updateRuleInActiveForm: (ruleId, updates) => {
    const { selectedFormId, forms } = get();
    const updated = forms.map((f) =>
      f.id === selectedFormId
        ? markFormRulesDraft(
            f,
            (f.rules || []).map((r) => (r.id === ruleId ? { ...r, ...updates } : r))
          )
        : f
    );
    saveDemoForms(updated);
    set({ forms: updated });
  },

  removeRuleFromActiveForm: (ruleId) => {
    const { selectedFormId, forms } = get();
    const updated = forms.map((f) =>
      f.id === selectedFormId
        ? markFormRulesDraft(
            f,
            (f.rules || []).filter((r) => r.id !== ruleId)
          )
        : f
    );
    saveDemoForms(updated);
    set({ forms: updated });
  }
});
