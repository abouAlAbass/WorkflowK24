import React, { useState } from 'react';
import { Play, Plus, Trash2, FileSpreadsheet, RefreshCw, Copy, Check, KeyRound, Clock, Webhook } from 'lucide-react';
import type { WorkflowNodeCustomData, TriggerType, WorkflowVariable } from '../../types/workflow';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';
import { useSmartFormStore } from '../../store/useSmartFormStore';
import { getWorkflowRepository } from '../../services/repositoryManager';

interface TriggerConfigProps {
  nodeId: string;
  data: WorkflowNodeCustomData;
}

const CRON_PRESETS: Array<{ label: string; expr: string }> = [
  { label: 'Every 5m', expr: '*/5 * * * *' },
  { label: 'Hourly', expr: '0 * * * *' },
  { label: 'Daily 08:00', expr: '0 8 * * *' },
  { label: 'Weekdays 09:00', expr: '0 9 * * 1-5' }
];

export const TriggerConfig: React.FC<TriggerConfigProps> = ({ nodeId, data }) => {
  const { updateNodeData, setCurrentTab, workflowName } = useWorkflowStore();
  const { forms, selectForm } = useSmartFormStore();

  const trigger = data.triggerData || {
    label: 'Workflow Trigger',
    triggerType: 'manual' as TriggerType,
    eventName: 'On_Start',
    variables: []
  };

  const [varName, setVarName] = useState('');
  const [varType, setVarType] = useState<'string' | 'number' | 'boolean' | 'date'>('string');
  const [varDefault, setVarDefault] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [rotatedSecret, setRotatedSecret] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);
  const [rotateError, setRotateError] = useState<string | null>(null);

  const workflowKey = (workflowName || 'workflow')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'workflow';

  const apiBase = (import.meta.env.VITE_API_BASE_URL as string) || `${window.location.origin}/api`;
  const webhookUrl = `${apiBase.replace(/\/$/, '')}/webhooks/${workflowKey}`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(webhookUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Fallback ignored in headless environments
    }
  };

  const handleCopySecret = async () => {
    if (!rotatedSecret) return;
    try {
      await navigator.clipboard.writeText(rotatedSecret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      // Fallback ignored in headless environments
    }
  };

  const handleRotateSecret = async () => {
    setRotating(true);
    setRotateError(null);
    try {
      const result = await getWorkflowRepository().rotateWebhookSecret(workflowKey);
      setRotatedSecret(result.secret);
    } catch (err: unknown) {
      setRotateError(err instanceof Error ? err.message : 'Save the workflow definition first to rotate its webhook secret.');
    } finally {
      setRotating(false);
    }
  };

  const handleTriggerTypeChange = (type: TriggerType) => {
    updateNodeData(nodeId, {
      triggerData: {
        ...trigger,
        triggerType: type,
        webhookEnabled: type === 'webhook'
      }
    });
  };

  const handleAddVariable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!varName.trim()) return;

    const newVar: WorkflowVariable = {
      name: varName.trim().replace(/\s+/g, '_'),
      type: varType,
      defaultValue: varDefault
    };

    updateNodeData(nodeId, {
      triggerData: {
        ...trigger,
        variables: [...(trigger.variables || []), newVar]
      }
    });

    setVarName('');
    setVarDefault('');
  };

  const handleRemoveVariable = (index: number) => {
    const updated = [...(trigger.variables || [])];
    updated.splice(index, 1);
    updateNodeData(nodeId, {
      triggerData: {
        ...trigger,
        variables: updated
      }
    });
  };

  const inputClass = "w-full px-3.5 py-2.5 rounded-xl text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[#0F172A] dark:text-slate-100 placeholder-[#64748B] dark:placeholder-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#2563EB] shadow-2xs transition-all";

  return (
    <div className="space-y-5 text-[#0F172A] dark:text-slate-100">
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-[#0F172A] dark:text-slate-200">Trigger Title / Label</label>
        <input
          type="text"
          value={data.label || ''}
          onChange={(e) => updateNodeData(nodeId, { label: e.target.value })}
          className={inputClass}
          placeholder="e.g. Employee Onboarding Form"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="trigger-event-type" className="text-xs font-bold text-[#0F172A] dark:text-slate-200 flex items-center gap-1.5">
          <Play className="w-3.5 h-3.5 text-[#059669] dark:text-emerald-400" />
          <span>Mode de déclenchement</span>
        </label>
        <select
          id="trigger-event-type"
          value={trigger.triggerType}
          onChange={(e) => handleTriggerTypeChange(e.target.value as TriggerType)}
          className={inputClass}
        >
          <option value="manual">Manuel</option>
          <option value="form">Formulaire SmartForm</option>
          <option value="webhook">Webhook HMAC (SHA-256)</option>
          <option value="cron">Planification CRON</option>
          <option value="schedule">Planification CRON (Legacy)</option>
          <option value="item_created">Database Record Event</option>
        </select>
      </div>

      {trigger.triggerType === 'webhook' && (
        <div className="p-3 rounded-2xl border border-cyan-200 dark:border-cyan-900/60 bg-cyan-50/40 dark:bg-cyan-950/20 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#0891B2] dark:text-cyan-300">
            <Webhook className="w-3.5 h-3.5" />
            <span>Webhook HMAC-SHA256</span>
          </div>

          <div className="space-y-1">
            <label htmlFor="trigger-webhook-url" className="text-[11px] font-bold text-[#475569] dark:text-slate-300 block">
              URL du Webhook (POST)
            </label>
            <div className="flex gap-1.5">
              <input
                id="trigger-webhook-url"
                type="text"
                readOnly
                value={webhookUrl}
                className={`${inputClass} font-mono !text-[11px] flex-1`}
              />
              <button
                type="button"
                onClick={handleCopyUrl}
                className="px-2.5 py-2 rounded-xl bg-white dark:bg-slate-800 border border-cyan-300 dark:border-cyan-800 text-[#0891B2] dark:text-cyan-300 hover:bg-cyan-50 dark:hover:bg-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                title="Copy Webhook URL"
                aria-label="Copy Webhook URL"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={rotating}
            onClick={handleRotateSecret}
            className="w-full py-2 px-3 rounded-xl bg-[#0891B2] hover:bg-cyan-700 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>{rotating ? 'Régénération...' : 'Régénérer le secret HMAC'}</span>
          </button>

          {rotatedSecret && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-1.5">
              <p className="text-[10px] font-bold text-amber-800 dark:text-amber-300">
                Nouveau secret (affiché une seule fois) :
              </p>
              <div className="flex gap-1.5 items-center">
                <code className="text-[10px] font-mono break-all flex-1 text-[#0F172A] dark:text-slate-100">
                  {rotatedSecret}
                </code>
                <button
                  type="button"
                  onClick={handleCopySecret}
                  className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 cursor-pointer shrink-0"
                  aria-label="Copy HMAC Secret"
                >
                  {copiedSecret ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>
          )}

          {rotateError && (
            <div role="alert" className="text-[11px] font-semibold text-rose-700 dark:text-rose-400">
              {rotateError}
            </div>
          )}

          <p className="text-[10px] text-[#475569] dark:text-slate-400 leading-relaxed">
            En-têtes requis : <code className="font-mono">X-Tamam-Signature: sha256=&lt;hmac&gt;</code> et{' '}
            <code className="font-mono">X-Tamam-Delivery-Id</code>. Payload injecté dans{' '}
            <code className="font-mono">vars.webhookPayload</code>.
          </p>
        </div>
      )}

      {(trigger.triggerType === 'cron' || trigger.triggerType === 'schedule') && (
        <div className="p-3 rounded-2xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 space-y-2.5">
          <label htmlFor="trigger-cron-expression" className="text-xs font-bold text-[#0F172A] dark:text-slate-200 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#D97706] dark:text-amber-400" />
            <span>Expression CRON (UTC)</span>
          </label>
          <input
            id="trigger-cron-expression"
            type="text"
            value={trigger.cronExpression || ''}
            onChange={(e) =>
              updateNodeData(nodeId, {
                triggerData: { ...trigger, cronExpression: e.target.value }
              })
            }
            className={`${inputClass} font-mono`}
            placeholder="*/5 * * * *"
          />
          <div className="flex flex-wrap gap-1.5">
            {CRON_PRESETS.map((preset) => (
              <button
                key={preset.expr}
                type="button"
                onClick={() =>
                  updateNodeData(nodeId, {
                    triggerData: { ...trigger, cronExpression: preset.expr }
                  })
                }
                className="px-2 py-1 rounded-lg text-[10px] font-mono font-bold bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950/60 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {trigger.triggerType === 'form' && (
        <div className="p-3 rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#0F172A] dark:text-slate-200 flex items-center gap-1.5">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#2563EB] dark:text-blue-400" />
              <span>Bound Start SmartForm</span>
            </label>
            {trigger.formId && (
              <button
                type="button"
                onClick={() => {
                  selectForm(trigger.formId!);
                  setCurrentTab('smartforms');
                }}
                className="text-[10px] font-bold text-[#2563EB] dark:text-blue-400 hover:underline cursor-pointer"
              >
                Edit Form →
              </button>
            )}
          </div>

          <select
            value={trigger.formId || ''}
            onChange={(e) =>
              updateNodeData(nodeId, {
                triggerData: { ...trigger, formId: e.target.value || undefined }
              })
            }
            className={inputClass}
          >
            <option value="">— Select a No-Code SmartForm —</option>
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title} ({f.fields.filter((x) => x.type !== 'section').length} fields)
              </option>
            ))}
          </select>

          {trigger.formId && (
            <button
              type="button"
              onClick={() => {
                const chosen = forms.find((f) => f.id === trigger.formId);
                if (!chosen) return;
                const syncedVars: WorkflowVariable[] = chosen.fields
                  .filter((fld) => fld.type !== 'section')
                  .map((fld) => ({
                    name: fld.name,
                    type:
                      fld.type === 'number' || fld.type === 'currency'
                        ? 'number'
                        : fld.type === 'checkbox'
                        ? 'boolean'
                        : fld.type === 'date'
                        ? 'date'
                        : 'string',
                    defaultValue: fld.defaultValue || ''
                  }));
                updateNodeData(nodeId, {
                  triggerData: {
                    ...trigger,
                    variables: syncedVars
                  }
                });
              }}
              className="w-full py-1.5 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-[#2563EB] dark:text-blue-400 flex items-center justify-center gap-1.5 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-700"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Sync Form Fields → Payload Variables</span>
            </button>
          )}
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-xs font-bold text-[#0F172A] dark:text-slate-200">Event Identifier Name</label>
        <input
          type="text"
          value={trigger.eventName || ''}
          onChange={(e) => updateNodeData(nodeId, {
            triggerData: { ...trigger, eventName: e.target.value }
          })}
          className={`${inputClass} font-mono`}
          placeholder="Onboarding_Submit_V1"
        />
      </div>

      <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[#0F172A] dark:text-slate-200">
            Payload Input Variables ({trigger.variables?.length || 0})
          </label>
          <span className="text-[10px] text-[#059669] dark:text-emerald-400 font-bold">Available downstream</span>
        </div>

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {trigger.variables?.map((v, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs shadow-2xs"
            >
              <div>
                <span className="font-mono font-bold text-[#059669] dark:text-emerald-400">{`{${v.name}}`}</span>
                <span className="text-[10px] text-[#475569] dark:text-slate-400 font-medium ml-2">({v.type})</span>
                {v.defaultValue && (
                  <span className="text-[10px] text-[#475569] dark:text-slate-400 block font-mono">
                    Default: "{v.defaultValue}"
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemoveVariable(idx)}
                className="p-1 text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors cursor-pointer"
                title="Remove variable"
                aria-label={`Remove variable ${v.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddVariable} className="space-y-2 pt-1">
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Variable Name (e.g. EmployeeName)"
              value={varName}
              onChange={(e) => setVarName(e.target.value)}
              className={`flex-1 ${inputClass} font-mono`}
            />
            <select
              value={varType}
              onChange={(e) => setVarType(e.target.value as any)}
              className={`${inputClass} !w-28`}
            >
              <option value="string">string</option>
              <option value="number">number</option>
              <option value="boolean">boolean</option>
              <option value="date">date</option>
            </select>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Default Value (optional)"
              value={varDefault}
              onChange={(e) => setVarDefault(e.target.value)}
              className={`flex-1 ${inputClass}`}
            />
            <button
              type="submit"
              className="px-3.5 py-2 bg-[#059669] hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Variable</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
