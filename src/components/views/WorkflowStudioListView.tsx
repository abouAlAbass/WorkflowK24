import React, { useMemo, useState } from 'react';
import {
  Workflow,
  Plus,
  Search,
  Edit3,
  History,
  Trash2,
  GitBranch,
  Layers,
  Clock,
  ShieldCheck,
  X,
  RotateCcw,
  CheckCircle2,
  Package
} from 'lucide-react';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';
import { getWorkflowRepository } from '../../services/repositoryManager';
import type { SavedWorkflowRecord, WorkflowVersionRecord } from '../../types/workflow';

interface WorkflowStudioListViewProps {
  onOpenPackageModal?: () => void;
}

export const WorkflowStudioListView: React.FC<WorkflowStudioListViewProps> = ({
  onOpenPackageModal
}) => {
  const {
    savedWorkflows,
    activeInstances,
    createNewWorkflow,
    editWorkflow,
    deleteWorkflowFromDb,
    importWorkflowJson
  } = useWorkflowStore();

  const [search, setSearch] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState('Operations');
  const [newTemplate, setNewTemplate] = useState<'empty' | 'onboarding' | 'expense' | 'itAccess'>('empty');

  const [historyWorkflow, setHistoryWorkflow] = useState<SavedWorkflowRecord | null>(null);
  const [versions, setVersions] = useState<WorkflowVersionRecord[]>([]);
  const [isLoadingVersions, setIsLoadingVersions] = useState(false);

  const filteredWorkflows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return savedWorkflows;
    return savedWorkflows.filter(
      (wf) =>
        wf.name.toLowerCase().includes(q) ||
        wf.id.toLowerCase().includes(q) ||
        (wf.category || '').toLowerCase().includes(q)
    );
  }, [savedWorkflows, search]);

  const runningInstancesByWorkflow = useMemo(() => {
    const map = new Map<string, number>();
    for (const inst of activeInstances) {
      if (inst.status === 'RUNNING' || inst.status === 'WAITING' || inst.status === 'SUSPENDED') {
        const key = (inst.workflowName || '').toLowerCase();
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    return map;
  }, [activeInstances]);

  const handleOpenHistory = async (wf: SavedWorkflowRecord) => {
    setHistoryWorkflow(wf);
    setIsLoadingVersions(true);
    try {
      const repo = getWorkflowRepository();
      if (repo.getDefinitionVersions) {
        const list = await repo.getDefinitionVersions(wf.id);
        setVersions(list);
      } else if (wf.versions && wf.versions.length > 0) {
        setVersions(wf.versions);
      } else {
        setVersions([
          {
            versionId: 1,
            versionNumber: wf.activeVersionNumber || 1,
            graphJson: JSON.stringify(wf.schema),
            isActive: true,
            publishedBy: 'studio',
            publishedAt: wf.savedAt,
            changelog: 'Version active',
            activeInstancesCount: 0
          }
        ]);
      }
    } catch {
      setVersions(wf.versions || []);
    } finally {
      setIsLoadingVersions(false);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createNewWorkflow({
      name: newName.trim() || 'Nouveau Workflow',
      description: newDescription.trim(),
      category: newCategory,
      templateKey: newTemplate
    });
    setIsCreateModalOpen(false);
    setNewName('');
    setNewDescription('');
  };

  const handleLoadVersionInEditor = (wf: SavedWorkflowRecord, ver: WorkflowVersionRecord) => {
    try {
      const parsed = JSON.parse(ver.graphJson);
      editWorkflow(wf.id);
      importWorkflowJson({
        ...parsed,
        id: wf.id,
        name: wf.name,
        version: `${ver.versionNumber}.0.0`
      });
      setHistoryWorkflow(null);
    } catch (err) {
      console.error('Failed to parse legacy version schema:', err);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-600 text-white shadow-sm">
                <Workflow className="w-5 h-5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Workflow Studio</h1>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Créez, éditez et publiez de nouvelles versions de vos workflows. Les instances en cours continuent automatiquement sur leur version legacy.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {onOpenPackageModal && (
              <button
                type="button"
                onClick={onOpenPackageModal}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Package className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Packages</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              data-testid="studio-new-workflow-btn"
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nouveau Workflow</span>
            </button>
          </div>
        </div>

        {/* Search & Legacy Guarantee Banner */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un workflow par nom, clé ou catégorie..."
              aria-label="Rechercher un workflow"
              className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Versioning immuable actif · Les anciens schémas et instances en cours sont préservés.</span>
          </div>
        </div>

        {/* Workflows Grid */}
        {filteredWorkflows.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-12 text-center space-y-3">
            <Workflow className="w-10 h-10 text-slate-400 mx-auto" />
            <h2 className="text-base font-semibold">Aucun workflow trouvé</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Commencez par créer un nouveau workflow visuel ou ajustez votre recherche.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Créer un workflow</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredWorkflows.map((wf) => {
              const activeVer = wf.activeVersionNumber ?? (Number(wf.schema?.version) || 1);
              const verCount = wf.versionsCount ?? wf.versions?.length ?? activeVer;
              const runningCount =
                runningInstancesByWorkflow.get(wf.id.toLowerCase()) ||
                runningInstancesByWorkflow.get(wf.name.toLowerCase()) ||
                0;

              return (
                <div
                  key={wf.id}
                  data-testid={`workflow-card-${wf.id}`}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-blue-300 dark:hover:border-blue-700 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate" title={wf.name}>
                          {wf.name}
                        </h3>
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          {wf.id}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
                        v{activeVer}
                      </span>
                    </div>

                    {wf.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {wf.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-medium">
                        {wf.category || 'General'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Layers className="w-3 h-3" />
                        {verCount} version{verCount > 1 ? 's' : ''}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <GitBranch className="w-3 h-3" />
                        {wf.schema?.nodes?.length ?? 0} nœuds
                      </span>
                      {runningCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 font-semibold">
                          <Clock className="w-3 h-3" />
                          {runningCount} en cours
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => editWorkflow(wf.id)}
                      className="flex-1 px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Éditer / Nouvelle v{activeVer + 1}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenHistory(wf)}
                      title="Historique des versions et schémas legacy"
                      aria-label={`Historique des versions de ${wf.name}`}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <History className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteWorkflowFromDb(wf.id)}
                      title="Supprimer ce workflow"
                      aria-label={`Supprimer ${wf.name}`}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create New Workflow Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-[9998] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Créer un nouveau Workflow</h2>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Fermer"
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label htmlFor="new-wf-name" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nom du workflow
              </label>
              <input
                id="new-wf-name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="ex. Validation Permis de Travail"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="new-wf-cat" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Catégorie
                </label>
                <input
                  id="new-wf-cat"
                  type="text"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="new-wf-tpl" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Modèle de départ
                </label>
                <select
                  id="new-wf-tpl"
                  value={newTemplate}
                  onChange={(e) => setNewTemplate(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                >
                  <option value="empty">Canvas vierge</option>
                  <option value="onboarding">Onboarding RH</option>
                  <option value="expense">Note de frais</option>
                  <option value="itAccess">Accès IT</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="new-wf-desc" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Description
              </label>
              <textarea
                id="new-wf-desc"
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Objectif métier du processus..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                Ouvrir dans le Designer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Version History & Legacy Schemas Modal */}
      {historyWorkflow && (
        <div className="fixed inset-0 z-[9998] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-600" />
                  <span>Historique des versions — {historyWorkflow.name}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Chaque version publiée conserve son schéma JSON complet. Les instances démarrées sur une version legacy terminent dessus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryWorkflow(null)}
                aria-label="Fermer l'historique"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {isLoadingVersions ? (
                <p className="text-sm text-slate-500 text-center py-8">Chargement des versions...</p>
              ) : versions.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">Aucune version enregistrée.</p>
              ) : (
                versions.map((ver) => (
                  <div
                    key={ver.versionId}
                    className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      ver.isActive
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-full bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900">
                          v{ver.versionNumber}
                        </span>
                        {ver.isActive ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Active (nouvelles instances)
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            Legacy (schéma archivé)
                          </span>
                        )}
                        {(ver.activeInstancesCount ?? 0) > 0 && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                            {ver.activeInstancesCount} instance{(ver.activeInstancesCount ?? 0) > 1 ? 's' : ''} en cours
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300">
                        {ver.changelog || 'Version publiée via Workflow Studio'}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Publié par <span className="font-medium">{ver.publishedBy}</span> · {new Date(ver.publishedAt).toLocaleString()}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleLoadVersionInEditor(historyWorkflow, ver)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{ver.isActive ? 'Éditer' : 'Charger ce schéma'}</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
