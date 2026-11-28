import type { WorkflowInstance } from '../../types/workflow';
import { getWorkflowRepository } from '../../services/repositoryManager';
import type { ExecutionSlice, WorkflowSliceCreator } from './types';
import { INITIAL_INSTANCES, INITIAL_ACTION_TASKS } from './seedData';

export const createExecutionSlice: WorkflowSliceCreator<ExecutionSlice> = (set, get) => ({
  isSimulating: false,
  activeSimNodeId: null,
  simulationLogs: [],
  activeInstances: INITIAL_INSTANCES,
  actionItemTasks: INITIAL_ACTION_TASKS,

  resolveTask: (taskId, outcomeId, comment, formPatch) => {
    const task = get().actionItemTasks.find((t) => t.id === taskId);
    if (!task) return;

    const effectivePatch =
      task.formMode === 'editable' && formPatch && Object.keys(formPatch).length > 0
        ? formPatch
        : undefined;

    const repo = getWorkflowRepository();
    repo.completeTask(taskId, outcomeId, comment, effectivePatch).catch((err: unknown) => {
      console.warn('Repository task completion error:', err);
    });

    const isRejected =
      outcomeId.toLowerCase().includes('reject') || outcomeId.toLowerCase().includes('deny');

    set((state) => ({
      actionItemTasks: state.actionItemTasks.filter((t) => t.id !== taskId),
      activeInstances: state.activeInstances.map((inst) => {
        if (inst.id === task.instanceId) {
          return {
            ...inst,
            status: isRejected ? 'FAILED' : 'COMPLETED',
            progress: 100,
            currentStep: isRejected ? 'Rejected by Approver' : 'Completed Successfully'
          };
        }
        return inst;
      }),
      simulationLogs: [
        {
          timestamp: new Date().toLocaleTimeString(),
          nodeId: taskId,
          nodeName: task.title,
          status: isRejected ? 'error' : 'success',
          message: `Decision outcome "${outcomeId.toUpperCase()}" logged for ${task.instanceId}.${comment ? ` Comment: "${comment}"` : ''}`
        },
        ...state.simulationLogs
      ]
    }));
  },

  launchQuickWorkflow: (templateKey) => {
    get().loadTemplate(templateKey);
    const newId = `INST-${Math.floor(1000 + Math.random() * 9000)}`;
    const titles = {
      onboarding: 'Employee Onboarding Process',
      expense: 'Purchase Request ($3,200)',
      itAccess: 'System & AD Access Request'
    };
    const newInst: WorkflowInstance = {
      id: newId,
      workflowName: titles[templateKey] || 'Custom Workflow',
      templateKey,
      requester: 'Mohamed Fetni',
      requesterAvatar: '/avatars/user-1.svg',
      startedAt: 'Just now',
      currentStep: 'Trigger Fired',
      progress: 25,
      status: 'RUNNING',
      duration: '0m 05s',
      department: 'Operations'
    };

    set((state) => ({
      activeInstances: [newInst, ...state.activeInstances],
      currentTab: 'designer',
      simulationLogs: [
        {
          timestamp: new Date().toLocaleTimeString(),
          nodeId: newId,
          nodeName: newInst.workflowName,
          status: 'info',
          message: `Workflow Instance ${newId} initiated by Mohamed Fetni.`
        },
        ...state.simulationLogs
      ]
    }));
  },

  startSimulation: () => {
    const { nodes } = get();
    const startNode = nodes.find((n) => n.data.nodeType === 'trigger');
    if (!startNode) return;

    set({
      isSimulating: true,
      activeSimNodeId: startNode.id,
      simulationLogs: [
        {
          timestamp: new Date().toLocaleTimeString(),
          nodeId: startNode.id,
          nodeName: startNode.data.label,
          status: 'info',
          message: `Workflow started by event "${startNode.data.triggerData?.eventName || 'Form Submit'}"`
        }
      ]
    });
  },

  stopSimulation: () => {
    set({
      isSimulating: false,
      activeSimNodeId: null
    });
  },

  stepSimulation: () => {
    const { activeSimNodeId, nodes, edges, simulationLogs } = get();
    if (!activeSimNodeId) return;

    const currentNode = nodes.find((n) => n.id === activeSimNodeId);
    if (!currentNode) return;

    const outgoingEdges = edges.filter((e) => e.source === activeSimNodeId);

    if (outgoingEdges.length === 0 || currentNode.data.nodeType === 'end') {
      set({
        activeSimNodeId: null,
        isSimulating: false,
        simulationLogs: [
          ...simulationLogs,
          {
            timestamp: new Date().toLocaleTimeString(),
            nodeId: currentNode.id,
            nodeName: currentNode.data.label,
            status: 'success',
            message: `Workflow execution completed at "${currentNode.data.label}".`
          }
        ]
      });
      return;
    }

    const nextEdge = outgoingEdges[0];
    const nextNode = nodes.find((n) => n.id === nextEdge.target);

    if (nextNode) {
      set({
        activeSimNodeId: nextNode.id,
        simulationLogs: [
          ...simulationLogs,
          {
            timestamp: new Date().toLocaleTimeString(),
            nodeId: nextNode.id,
            nodeName: nextNode.data.label,
            status: 'info',
            message: `Transitioned via path "${nextEdge.label || 'Default'}" to "${nextNode.data.label}".`,
            outcome: nextEdge.label as string
          }
        ]
      });
    }
  }
});
