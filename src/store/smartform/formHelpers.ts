import type { SmartFormDefinition, SmartFormField } from '../../types/smartform';
import type { SmartObjectEntity } from '../../types/workflow';
import { formatHumanLabel, getApiConfig } from './initialForms';

export function markFormFieldsDraft(
  form: SmartFormDefinition,
  nextFields: SmartFormField[]
): SmartFormDefinition {
  const alreadyDraft = form.hasUnpublishedDraft || form.latestVersionStatus === 'Draft';
  const nextNum = alreadyDraft ? (form.latestVersionNumber || 1) : (form.latestVersionNumber || 1) + 1;
  return {
    ...form,
    fields: nextFields,
    draftFields: nextFields,
    latestVersionNumber: nextNum,
    latestVersionStatus: 'Draft' as const,
    hasUnpublishedDraft: true,
    updatedAt: new Date().toISOString()
  };
}

export function buildGeneratedSmartForm(
  smartObject: SmartObjectEntity,
  linkedWorkflowKey?: string
): SmartFormDefinition {
  const generatedFields: SmartFormField[] = smartObject.fields.map((sf, idx) => {
    const lower = sf.type.toLowerCase();
    let type: SmartFormField['type'] = 'text';
    if (lower === 'number') {
      type = /amount|salary|price|cost|total/i.test(sf.name) ? 'currency' : 'number';
    } else if (lower === 'boolean') {
      type = 'checkbox';
    } else if (lower === 'datetime') {
      type = 'date';
    }

    return {
      id: `gen-${idx + 1}-${Date.now()}`,
      name: sf.name,
      label: formatHumanLabel(sf.name),
      type,
      required: Boolean(sf.isRequired && !sf.isPrimaryKey),
      readOnly: Boolean(sf.isPrimaryKey),
      width: 'half',
      placeholder: sf.isPrimaryKey ? 'Auto-generated Primary Key' : `Enter ${formatHumanLabel(sf.name)}...`
    };
  });

  return {
    id: `form-${smartObject.id}`,
    name: `${smartObject.name}Form`,
    title: `${smartObject.displayName} Form`,
    description: `Auto-generated No-Code SmartForm bound to ${smartObject.displayName} (${smartObject.name}).`,
    category: smartObject.category || 'Custom',
    linkedSmartObjectId: smartObject.id,
    linkedWorkflowKey: linkedWorkflowKey || null,
    status: 'Published',
    submissionsCount: 0,
    updatedAt: new Date().toISOString(),
    fields: generatedFields
  };
}

export async function saveFormToRemoteApi(stamped: SmartFormDefinition): Promise<SmartFormDefinition> {
  const { baseUrl, headers } = getApiConfig();
  let res: Response | null = null;
  try {
    res = await fetch(`${baseUrl}/smartforms/${encodeURIComponent(stamped.id)}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ ...stamped, expectedVersion: stamped.version })
    });
    if (res.status === 404) {
      res = await fetch(`${baseUrl}/smartforms`, {
        method: 'POST',
        headers,
        body: JSON.stringify(stamped)
      });
    }
  } catch {
    res = null;
  }

  if (res?.status === 409) {
    throw new Error(
      'CONCURRENT_MODIFICATION: this form was modified by another user. Reload it and re-apply your changes.'
    );
  }
  if (res?.status === 422) {
    const errBody = await res.text();
    let msg = 'CYCLIC_FORM_RULE: Circular dependency detected in form rules.';
    try {
      const parsed = JSON.parse(errBody);
      if (parsed?.error) msg = parsed.error;
    } catch {
      if (errBody) msg = errBody;
    }
    throw new Error(msg);
  }
  if (res?.ok) {
    try {
      const saved: SmartFormDefinition = await res.json();
      return {
        ...stamped,
        ...saved,
        fields: saved.draftFields ?? saved.fields ?? stamped.fields,
        rules: saved.draftRules ?? saved.rules ?? stamped.rules
      };
    } catch {
      return stamped;
    }
  }
  return stamped;
}
