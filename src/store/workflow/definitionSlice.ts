import type { Node, Edge } from '@xyflow/react';
import type {
  WorkflowNodeCustomData,
  SavedWorkflowRecord,
  SmartObjectEntity,
  SmartObjectField
} from '../../types/workflow';
import { getWorkflowRepository } from '../../services/repositoryManager';
import type { DefinitionSlice, WorkflowSliceCreator } from './types';
import {
  STORAGE_KEY,
  INITIAL_SMART_OBJECTS,
  INITIAL_SMART_OBJECT_DATA,
  getInitialSavedWorkflows
} from './seedData';
import { getWorkflowTemplate } from './templates';
import { EMPTY_HISTORY } from './graphHelpers';
import { flattenStageGraph, validateWorkflowGraph } from './validationHelper';

export const createDefinitionSlice: WorkflowSliceCreator<DefinitionSlice> = (set, get) => ({
  workflowName: 'Employee Onboarding Approval Workflow',
  workflowDescription: 'Tamam automated workflow for employee hiring & department head approval.',
  savedWorkflows: getInitialSavedWorkflows(),
  smartObjects: INITIAL_SMART_OBJECTS,
  smartObjectData: INITIAL_SMART_OBJECT_DATA,

  setWorkflowName: (name) => set({ workflowName: name }),
  setWorkflowDescription: (desc) => set({ workflowDescription: desc }),

  loadTemplate: (templateKey) => {
    const tpl = getWorkflowTemplate(templateKey);
    set({ ...tpl, activeStageId: null, stageStack: [], ...EMPTY_HISTORY });
  },

  exportWorkflowJson: () => {
    const state = get();
    const { rootNodes, rootEdges } = flattenStageGraph(state.nodes, state.edges, state.stageStack);

    return {
      id: `wf-${Date.now()}`,
      name: state.workflowName,
      version: '1.0.0',
      description: state.workflowDescription,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      nodes: rootNodes.map((n) => ({
        id: n.id,
        type: n.type || 'trigger',
        position: n.position,
        data: n.data
      })),
      edges: rootEdges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle || null,
        targetHandle: e.targetHandle || null,
        label: (e.label as string) || ''
      }))
    };
  },

  importWorkflowJson: (schema) => {
    try {
      const importedNodes: Node<WorkflowNodeCustomData>[] = schema.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        position: n.position,
        data: n.data
      }));
      const importedEdges: Edge[] = schema.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle || undefined,
        targetHandle: e.targetHandle || undefined,
        label: e.label || '',
        animated: true,
        style: { stroke: '#0284c7', strokeWidth: 2 }
      }));

      set({
        workflowName: schema.name || 'Imported Workflow',
        workflowDescription: schema.description || '',
        nodes: importedNodes,
        edges: importedEdges,
        selectedNodeId: importedNodes[0]?.id || null,
        activeStageId: null,
        stageStack: [],
        ...EMPTY_HISTORY
      });
    } catch (err) {
      console.error('Failed to import workflow schema:', err);
    }
  },

  saveWorkflowToDb: (customName) => {
    const schema = get().exportWorkflowJson();
    if (customName) schema.name = customName;
    const record: SavedWorkflowRecord = {
      id: schema.id,
      name: schema.name,
      savedAt: new Date().toLocaleTimeString() + ', ' + new Date().toLocaleDateString(),
      schema
    };

    const updated = [record, ...get().savedWorkflows.filter((r) => r.name !== schema.name)];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('LocalStorage save error:', e);
    }

    getWorkflowRepository()
      .saveDefinition(record)
      .catch((err: unknown) => console.warn('Repository save definition error:', err));

    set({ savedWorkflows: updated });
    return record;
  },

  loadWorkflowFromDb: (id) => {
    const record = get().savedWorkflows.find((r) => r.id === id);
    if (record) get().importWorkflowJson(record.schema);
  },

  deleteWorkflowFromDb: (id) => {
    const updated = get().savedWorkflows.filter((r) => r.id !== id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (e) {
      console.error('LocalStorage delete error:', e);
    }
    getWorkflowRepository()
      .deleteDefinition(id)
      .catch((err: unknown) => console.warn('Repository delete definition error:', err));
    set({ savedWorkflows: updated });
  },

  validateWorkflow: () => validateWorkflowGraph(get().nodes, get().edges),

  createSmartObject: async (entityData) => {
    const newId = `so-${entityData.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;
    const fields: SmartObjectField[] =
      entityData.fields && entityData.fields.length > 0
        ? entityData.fields
        : [{ name: 'Id', type: 'GUID', isPrimaryKey: true, isRequired: true }];

    const newEntity: SmartObjectEntity = {
      id: newId,
      name: entityData.name,
      displayName: entityData.displayName || entityData.name,
      description: entityData.description || '',
      category: entityData.category || 'Custom',
      recordsCount: 0,
      fields
    };

    set((state) => ({
      smartObjects: [newEntity, ...state.smartObjects],
      smartObjectData: { ...state.smartObjectData, [newId]: [] }
    }));

    try {
      await getWorkflowRepository().createSmartObject(newEntity);
    } catch (err) {
      console.warn('Repository createSmartObject error:', err);
    }
    return newEntity;
  },

  updateSmartObject: async (id, updates) => {
    set((state) => ({
      smartObjects: state.smartObjects.map((so) => (so.id === id ? { ...so, ...updates } : so))
    }));
    try {
      await getWorkflowRepository().updateSmartObject(id, updates);
    } catch (err) {
      console.warn('Repository updateSmartObject error:', err);
    }
  },

  deleteSmartObject: async (id) => {
    set((state) => {
      const nextData = { ...state.smartObjectData };
      delete nextData[id];
      return {
        smartObjects: state.smartObjects.filter((so) => so.id !== id),
        smartObjectData: nextData
      };
    });
    try {
      await getWorkflowRepository().deleteSmartObject(id);
    } catch (err) {
      console.warn('Repository deleteSmartObject error:', err);
    }
  },

  addSmartObjectField: (smartObjectId, field) => {
    set((state) => ({
      smartObjects: state.smartObjects.map((so) => {
        if (so.id !== smartObjectId) return so;
        const updatedExisting = field.isPrimaryKey
          ? so.fields.map((f) => ({ ...f, isPrimaryKey: false }))
          : so.fields;
        return { ...so, fields: [...updatedExisting, field] };
      })
    }));
    const so = get().smartObjects.find((s) => s.id === smartObjectId);
    if (so) {
      getWorkflowRepository().updateSmartObject(smartObjectId, { fields: so.fields }).catch(console.warn);
    }
  },

  deleteSmartObjectField: (smartObjectId, fieldName) => {
    set((state) => ({
      smartObjects: state.smartObjects.map((so) =>
        so.id === smartObjectId ? { ...so, fields: so.fields.filter((f) => f.name !== fieldName) } : so
      )
    }));
    const so = get().smartObjects.find((s) => s.id === smartObjectId);
    if (so) {
      getWorkflowRepository().updateSmartObject(smartObjectId, { fields: so.fields }).catch(console.warn);
    }
  },

  fetchSmartObjectRecords: async (smartObjectId) => {
    try {
      const records = await getWorkflowRepository().getSmartObjectRecords(smartObjectId);
      set((state) => ({
        smartObjectData: { ...state.smartObjectData, [smartObjectId]: records },
        smartObjects: state.smartObjects.map((so) =>
          so.id === smartObjectId ? { ...so, recordsCount: records.length } : so
        )
      }));
      return records;
    } catch (err) {
      console.warn('Repository fetchSmartObjectRecords error:', err);
      return get().smartObjectData[smartObjectId] || [];
    }
  },

  addSmartObjectRecord: async (smartObjectId, record) => {
    set((state) => {
      const updated = [record, ...(state.smartObjectData[smartObjectId] || [])];
      return {
        smartObjectData: { ...state.smartObjectData, [smartObjectId]: updated },
        smartObjects: state.smartObjects.map((so) =>
          so.id === smartObjectId ? { ...so, recordsCount: updated.length } : so
        )
      };
    });
    try {
      await getWorkflowRepository().addSmartObjectRecord(smartObjectId, record);
    } catch (err) {
      console.warn('Repository addSmartObjectRecord error:', err);
    }
  },

  updateSmartObjectRecord: async (smartObjectId, primaryKeyVal, updatedRecord) => {
    const pkField = get().smartObjects.find((s) => s.id === smartObjectId)?.fields.find((f) => f.isPrimaryKey)?.name || 'id';
    set((state) => {
      const updated = (state.smartObjectData[smartObjectId] || []).map((r) => {
        const rowPk = r[pkField] ?? r.id ?? r.Id ?? r.ID;
        return String(rowPk) === String(primaryKeyVal) ? { ...r, ...updatedRecord } : r;
      });
      return { smartObjectData: { ...state.smartObjectData, [smartObjectId]: updated } };
    });
    try {
      await getWorkflowRepository().updateSmartObjectRecord(smartObjectId, primaryKeyVal, updatedRecord);
    } catch (err) {
      console.warn('Repository updateSmartObjectRecord error:', err);
    }
  },

  deleteSmartObjectRecord: async (smartObjectId, primaryKeyVal) => {
    const pkField = get().smartObjects.find((s) => s.id === smartObjectId)?.fields.find((f) => f.isPrimaryKey)?.name || 'id';
    set((state) => {
      const updated = (state.smartObjectData[smartObjectId] || []).filter((r) => {
        const rowPk = r[pkField] ?? r.id ?? r.Id ?? r.ID;
        return String(rowPk) !== String(primaryKeyVal);
      });
      return {
        smartObjectData: { ...state.smartObjectData, [smartObjectId]: updated },
        smartObjects: state.smartObjects.map((s) =>
          s.id === smartObjectId ? { ...s, recordsCount: updated.length } : s
        )
      };
    });
    try {
      await getWorkflowRepository().deleteSmartObjectRecord(smartObjectId, primaryKeyVal);
    } catch (err) {
      console.warn('Repository deleteSmartObjectRecord error:', err);
    }
  }
});
