import { useState, useEffect } from 'react';
import { AppLayout } from './components/layout/AppLayout';
import { HomeDashboard } from './components/dashboard/HomeDashboard';
import { ActiveInstancesView } from './components/views/ActiveInstancesView';
import { DataModelsView } from './components/views/DataModelsView';
import { SmartFormsView } from './components/views/SmartFormsView';
import { ServicePortalView } from './components/views/ServicePortalView';
import { TaskCenterView } from './components/views/TaskCenterView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { UsersView } from './components/views/UsersView';
import { SettingsView } from './components/views/SettingsView';
import { HeaderToolbar } from './components/header/HeaderToolbar';
import { WorkflowStudioListView } from './components/views/WorkflowStudioListView';
import { NodePalette } from './components/palette/NodePalette';
import { WorkflowCanvas } from './components/canvas/WorkflowCanvas';
import { ConfigDrawer } from './components/sidebar/ConfigDrawer';
import { SimulatorPanel } from './components/modals/SimulatorPanel';
import { JsonSchemaModal } from './components/modals/JsonSchemaModal';
import { PackageTransferModal } from './components/modals/PackageTransferModal';
import { ValidationModal } from './components/modals/ValidationModal';
import { ModeSelectorModal } from './components/modals/ModeSelectorModal';
import { LoginCallbackHandler } from './components/auth/LoginCallbackHandler';
import { LandingPage } from './components/landing/LandingPage';
import { useWorkflowStore } from './hooks/useWorkflowStore';
import { useSmartFormStore } from './store/useSmartFormStore';
import { useUrlRouter } from './hooks/useUrlRouter';
import { getWorkflowRepository, repositoryManager } from './services/repositoryManager';
import { canAccessRoute } from './types/roles';

export function App() {
  const [isLoginCallback, setIsLoginCallback] = useState(
    () => typeof window !== 'undefined' && window.location.pathname === '/login/callback'
  );
  const { isLanding, navigateToWorkspace } = useUrlRouter();
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [jsonModalTab, setJsonModalTab] = useState<'export' | 'import' | 'database'>('export');
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);
  const [isDesignerPaletteOpen, setIsDesignerPaletteOpen] = useState(false);
  const [isDesignerInspectorOpen, setIsDesignerInspectorOpen] = useState(false);
  const [isMobileDesignerBannerDismissed, setIsMobileDesignerBannerDismissed] = useState(false);
  
  const currentTab = useWorkflowStore((state) => state.currentTab);
  const studioMode = useWorkflowStore((state) => state.studioMode);
  const isModeModalOpen = useWorkflowStore((state) => state.isModeModalOpen);
  const openModeModal = useWorkflowStore((state) => state.openModeModal);
  const closeModeModal = useWorkflowStore((state) => state.closeModeModal);
  const syncDataFromRepository = useWorkflowStore((state) => state.syncDataFromRepository);
  const syncForms = useSmartFormStore((state) => state.syncForms);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const shouldLock = !isLanding || isLoginCallback;
    root.classList.toggle('workspace-scroll-lock', shouldLock);
    return () => {
      root.classList.remove('workspace-scroll-lock');
    };
  }, [isLanding, isLoginCallback]);

  useEffect(() => {
    if (isLoginCallback || isLanding) return;
    syncDataFromRepository();
    syncForms();
  }, [isLoginCallback, isLanding, syncDataFromRepository, syncForms]);

  if (isLoginCallback) {
    return (
      <LoginCallbackHandler
        onComplete={() => setIsLoginCallback(false)}
        onOpenLogin={() => openModeModal()}
      />
    );
  }

  if (isLanding) {
    return <LandingPage onNavigateToWorkspace={navigateToWorkspace} />;
  }

  const handleOpenJsonModal = (tab: 'export' | 'import' | 'database' = 'export') => {
    setJsonModalTab(tab);
    setIsJsonModalOpen(true);
  };

  const renderCurrentView = () => {
    const repo = getWorkflowRepository();
    const authSession = repo.getAuthSession();
    const isConnected = repositoryManager.getMode() === 'connected' && authSession !== null;
    if (isConnected && !canAccessRoute(authSession.user.role, currentTab)) {
      return (
        <div className="flex-1 flex items-center justify-center p-8" role="alert">
          <div className="max-w-md w-full rounded-2xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-[#111827] p-6 text-center shadow-sm space-y-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Access Restricted (403)
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Your role ({authSession.user.role}) does not have permission to access system administration routes.
            </p>
          </div>
        </div>
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return <HomeDashboard onOpenPackageModal={() => setIsPackageModalOpen(true)} />;

      case 'portal':
        return <ServicePortalView />;

      case 'designer':
        if (studioMode === 'list') {
          return (
            <WorkflowStudioListView
              onOpenPackageModal={() => setIsPackageModalOpen(true)}
            />
          );
        }
        return (
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <HeaderToolbar
              onOpenJsonModal={handleOpenJsonModal}
              onOpenValidationModal={() => setIsValidationModalOpen(true)}
              onOpenPackageModal={() => setIsPackageModalOpen(true)}
            />
            {!isMobileDesignerBannerDismissed && (
              <div
                data-testid="mobile-designer-banner"
                className="md:hidden px-3 py-2 bg-amber-50 dark:bg-amber-950/60 border-b border-amber-200 dark:border-amber-800 text-[11px] font-medium text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2 shrink-0"
              >
                <span>
                  Consultation tactile activée · L&apos;édition complète par glisser-déposer est optimisée pour tablette ou ordinateur.
                </span>
                <button
                  type="button"
                  onClick={() => setIsMobileDesignerBannerDismissed(true)}
                  aria-label="Fermer le bandeau d'information"
                  className="px-1.5 py-0.5 rounded text-amber-700 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60 font-bold shrink-0 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}
            <div className="flex-1 flex overflow-hidden relative">
              <NodePalette
                isMobileOpen={isDesignerPaletteOpen}
                onCloseMobile={() => setIsDesignerPaletteOpen(false)}
              />
              <WorkflowCanvas
                isPaletteOpen={isDesignerPaletteOpen}
                isInspectorOpen={isDesignerInspectorOpen}
                onTogglePalette={() => {
                  setIsDesignerPaletteOpen((v) => !v);
                  setIsDesignerInspectorOpen(false);
                }}
                onToggleInspector={() => {
                  setIsDesignerInspectorOpen((v) => !v);
                  setIsDesignerPaletteOpen(false);
                }}
              />
              <ConfigDrawer
                isMobileOpen={isDesignerInspectorOpen}
                onCloseMobile={() => setIsDesignerInspectorOpen(false)}
              />
              <SimulatorPanel />
            </div>
          </div>
        );

      case 'smartforms':
        return <SmartFormsView />;

      case 'instances':
        return <ActiveInstancesView />;

      case 'smartobjects':
        return <DataModelsView />;

      case 'tasks':
        return <TaskCenterView />;

      case 'analytics':
        return <AnalyticsView />;

      case 'users':
        return <UsersView />;

      case 'settings':
        return <SettingsView />;

      default:
        return <HomeDashboard />;
    }
  };

  return (
    <AppLayout>
      {renderCurrentView()}

      {/* Designer Modals */}
      <JsonSchemaModal
        isOpen={isJsonModalOpen}
        initialTab={jsonModalTab}
        onClose={() => setIsJsonModalOpen(false)}
      />

      <PackageTransferModal
        isOpen={isPackageModalOpen}
        onClose={() => setIsPackageModalOpen(false)}
      />

      <ValidationModal
        isOpen={isValidationModalOpen}
        onClose={() => setIsValidationModalOpen(false)}
      />

      {/* Runtime Mode & Login Selector */}
      <ModeSelectorModal
        isOpen={isModeModalOpen}
        onClose={closeModeModal}
        canDismiss={true}
      />
    </AppLayout>
  );
}

export default App;
