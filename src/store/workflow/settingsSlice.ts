import { getWorkflowRepository, repositoryManager } from '../../services/repositoryManager';
import { isLandingPathname } from '../../hooks/useUrlRouter';
import type { SettingsSlice, WorkflowSliceCreator } from './types';
import { INITIAL_USERS } from './seedData';

export const createSettingsSlice: WorkflowSliceCreator<SettingsSlice> = (set) => ({
  theme: 'light',
  currentTab: 'dashboard',
  currentEnv: 'Development',
  appMode: repositoryManager.getMode(),
  isModeModalOpen:
    !repositoryManager.isConfigured() &&
    (typeof window === 'undefined' || !isLandingPathname(window.location.pathname)),
  users: INITIAL_USERS,

  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
  setCurrentTab: (tab) => set({ currentTab: tab }),
  setCurrentEnv: (env) => set({ currentEnv: env }),
  openModeModal: () => set({ isModeModalOpen: true }),
  closeModeModal: () => set({ isModeModalOpen: false }),

  syncDataFromRepository: async () => {
    const repo = getWorkflowRepository();
    try {
      const [instances, tasks, defs, smartObjects, users] = await Promise.all([
        repo.getInstances(),
        repo.getTasks(),
        repo.getDefinitions(),
        repo.getSmartObjects(),
        repo.getUsers()
      ]);
      set({
        activeInstances: instances,
        actionItemTasks: tasks,
        savedWorkflows: defs,
        smartObjects,
        users,
        appMode: repo.getMode()
      });
    } catch (e) {
      console.warn('Repository sync error, continuing with local state:', e);
    }
  },

  addUser: async (userData) => {
    const created = await getWorkflowRepository().createUser(userData);
    set((state) => ({ users: [...state.users, created] }));
    return created;
  },

  updateUser: async (id, updates) => {
    const updated = await getWorkflowRepository().updateUser(id, updates);
    set((state) => ({
      users: state.users.map((u) => (u.id === id ? { ...u, ...updated } : u))
    }));
    return updated;
  },

  resetUserPassword: async (id, newPassword) => {
    await getWorkflowRepository().resetUserPassword(id, newPassword);
  },

  deleteUser: async (id) => {
    await getWorkflowRepository().deleteUser(id);
    set((state) => ({ users: state.users.filter((u) => u.id !== id) }));
  }
});
