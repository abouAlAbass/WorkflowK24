import React, { useState } from 'react';
import {
  Package,
  Download,
  Upload,
  X,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  FileJson,
  Loader2
} from 'lucide-react';
import { getWorkflowRepository } from '../../services/repositoryManager';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';
import type {
  EnvironmentPackageManifest,
  PackageImportReport
} from '../../types/workflow';

interface PackageTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultWorkflowKey?: string;
}

export const PackageTransferModal: React.FC<PackageTransferModalProps> = ({
  isOpen,
  onClose,
  defaultWorkflowKey
}) => {
  const savedWorkflows = useWorkflowStore((state) => state.savedWorkflows);
  const syncDataFromRepository = useWorkflowStore((state) => state.syncDataFromRepository);

  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [selectedWorkflowKey, setSelectedWorkflowKey] = useState<string>(
    defaultWorkflowKey || savedWorkflows[0]?.id || ''
  );

  // Export state
  const [isExporting, setIsExporting] = useState(false);
  const [exportedManifest, setExportedManifest] = useState<EnvironmentPackageManifest | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Import state
  const [rawJson, setRawJson] = useState('');
  const [parsedManifest, setParsedManifest] = useState<EnvironmentPackageManifest | null>(null);
  const [dryRunReport, setDryRunReport] = useState<PackageImportReport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [appliedReport, setAppliedReport] = useState<PackageImportReport | null>(null);

  if (!isOpen) return null;

  const effectiveWorkflowKey = selectedWorkflowKey || defaultWorkflowKey || savedWorkflows[0]?.id || '';

  const triggerDownload = (manifest: EnvironmentPackageManifest) => {
    const filename = `${manifest.payload.workflow.workflowKey || 'package'}.tamam.json`;
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    if (!effectiveWorkflowKey) {
      setExportError('Sélectionnez un workflow à exporter.');
      return;
    }
    setIsExporting(true);
    setExportError(null);
    setExportedManifest(null);
    try {
      const manifest = await getWorkflowRepository().exportPackage(effectiveWorkflowKey);
      setExportedManifest(manifest);
      triggerDownload(manifest);
    } catch (err: any) {
      setExportError(err?.message || "Échec de l'export du package.");
    } finally {
      setIsExporting(false);
    }
  };

  const runDryRun = async (jsonText: string) => {
    setImportError(null);
    setDryRunReport(null);
    setAppliedReport(null);

    let parsed: EnvironmentPackageManifest;
    try {
      parsed = JSON.parse(jsonText);
      if (!parsed || !parsed.sha256 || !parsed.payload || !parsed.payload.workflow) {
        throw new Error('Format de manifeste .tamam.json invalide (sha256 et payload.workflow requis).');
      }
    } catch (err: any) {
      setImportError(err?.message || 'JSON invalide.');
      setParsedManifest(null);
      return;
    }

    setParsedManifest(parsed);
    setIsAnalyzing(true);
    try {
      const report = await getWorkflowRepository().importPackage(parsed, true);
      setDryRunReport(report);
    } catch (err: any) {
      setImportError(err?.message || "Échec de l'analyse dry-run (intégrité SHA-256 ou manifeste invalide).");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawJson(text);
      await runDryRun(text);
    } catch (err: any) {
      setImportError(err?.message || 'Impossible de lire le fichier sélectionné.');
    }
  };

  const handleApplyImport = async () => {
    if (!parsedManifest) return;
    setIsApplying(true);
    setImportError(null);
    try {
      const report = await getWorkflowRepository().importPackage(parsedManifest, false);
      setAppliedReport(report);
      await syncDataFromRepository();
    } catch (err: any) {
      setImportError(err?.message || "Échec de l'importation du package.");
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 text-start"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pkg-modal-title"
    >
      <div className="w-[calc(100vw-2rem)] sm:w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1F2937] shadow-2xl overflow-y-auto flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-[#F8FAFC] dark:bg-[#0B0F19] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 id="pkg-modal-title" className="text-sm font-extrabold text-[#0F172A] dark:text-white">
                Packages d&apos;Environnement (.tamam.json)
              </h2>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400">
                Promotion Dev → Test → Prod signée SHA-256 · Zéro secret de connexion exporté
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la modale de package"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#E2E8F0] dark:border-[#1F2937] px-5 pt-3 gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'export'}
            onClick={() => setActiveTab('export')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'export'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exporter (.tamam.json)</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'import'}
            onClick={() => setActiveTab('import')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-colors flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'import'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importer &amp; Dry-Run</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {activeTab === 'export' ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="pkg-export-workflow-select" className="font-bold text-[#0F172A] dark:text-slate-200 block mb-1.5">
                  Workflow à empaqueter
                </label>
                <select
                  id="pkg-export-workflow-select"
                  value={effectiveWorkflowKey}
                  onChange={(e) => setSelectedWorkflowKey(e.target.value)}
                  className="w-full bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-2.5 text-xs font-semibold text-[#0F172A] dark:text-slate-100"
                >
                  {savedWorkflows.length === 0 ? (
                    <option value="">Aucun workflow enregistré</option>
                  ) : (
                    savedWorkflows.map((wf) => (
                      <option key={wf.id} value={wf.id}>
                        {wf.name} ({wf.id})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <strong className="font-bold">Garantie Zéro Secret :</strong> Le package inclut la définition du workflow, les SmartForms et SmartObjects référencés, ainsi que les métadonnées des connexions (<code className="font-mono">id, name, serviceType, authMode</code>) sans jamais inclure de secret ou mot de passe.
                </div>
              </div>

              {exportError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                  {exportError}
                </div>
              )}

              {exportedManifest && (
                <div role="status" className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Package généré et téléchargé ({exportedManifest.payload.workflow.workflowKey}.tamam.json)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      SmartForms : <strong>{exportedManifest.payload.forms.length}</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      SmartObjects : <strong>{exportedManifest.payload.smartObjects.length}</strong>
                    </div>
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      Connexions : <strong>{exportedManifest.payload.connections.length}</strong>
                    </div>
                  </div>
                  <div className="text-[10px] font-mono text-slate-500 break-all">
                    SHA-256 : {exportedManifest.sha256}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isExporting || !effectiveWorkflowKey}
                  onClick={handleExport}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold flex items-center gap-2 cursor-pointer"
                >
                  {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  <span>Télécharger le .tamam.json</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label htmlFor="pkg-import-file" className="font-bold text-[#0F172A] dark:text-slate-200 block mb-1.5">
                  Fichier de package (.tamam.json)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="pkg-import-file"
                    type="file"
                    accept=".json,.tamam.json"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-slate-600 dark:text-slate-300 file:me-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 dark:file:bg-indigo-950/60 dark:file:text-indigo-300 cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pkg-import-json" className="font-bold text-[#0F172A] dark:text-slate-200 block mb-1">
                  Ou coller le JSON du manifeste
                </label>
                <textarea
                  id="pkg-import-json"
                  rows={5}
                  value={rawJson}
                  onChange={(e) => setRawJson(e.target.value)}
                  placeholder='{"sha256":"...","payload":{...}}'
                  className="w-full bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl p-2.5 text-[11px] font-mono text-[#0F172A] dark:text-slate-100"
                />
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    disabled={isAnalyzing || !rawJson.trim()}
                    onClick={() => runDryRun(rawJson)}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileJson className="w-3.5 h-3.5" />}
                    <span>Analyser l&apos;impact (Dry-Run)</span>
                  </button>
                </div>
              </div>

              {importError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                  {importError}
                </div>
              )}

              {dryRunReport && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-[#0F172A] dark:text-white">
                      Rapport d&apos;impact (Dry-Run) — <code className="font-mono">{dryRunReport.workflowKey}</code>
                    </h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                      SHA-256 Valide
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-slate-500 uppercase text-[10px]">Workflow</div>
                      <div>Créer : <strong>{dryRunReport.workflowsToCreate.length}</strong> · Mettre à jour (Draft) : <strong>{dryRunReport.workflowsToUpdate.length}</strong></div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-slate-500 uppercase text-[10px]">SmartForms</div>
                      <div>Créer : <strong>{dryRunReport.formsToCreate.length}</strong> · Mettre à jour (Draft) : <strong>{dryRunReport.formsToUpdate.length}</strong></div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                      <div className="font-bold text-slate-500 uppercase text-[10px]">SmartObjects</div>
                      <div>Créer : <strong>{dryRunReport.smartObjectsToCreate.length}</strong> · Mettre à jour (Draft) : <strong>{dryRunReport.smartObjectsToUpdate.length}</strong></div>
                    </div>
                  </div>

                  {dryRunReport.missingConnections.length > 0 && (
                    <div role="alert" className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-extrabold">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>{dryRunReport.missingConnections.length} connexion(s) manquante(s) dans cet environnement</span>
                      </div>
                      <p className="text-[11px]">
                        Des placeholders seront créés avec <code className="font-mono font-bold">HealthStatus = Unknown</code> (aucun secret). Pensez à configurer leurs identifiants dans Paramètres.
                      </p>
                      <ul className="list-disc ps-5 text-[11px] font-mono">
                        {dryRunReport.missingConnections.map((c) => (
                          <li key={c.id}>
                            {c.name} ({c.serviceType} · {c.authMode})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {appliedReport && (
                    <div role="status" className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-semibold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Importation atomique réussie ! Version Draft v{appliedReport.importedWorkflowVersionNumber} créée (les versions publiées existantes sont préservées).
                      </span>
                    </div>
                  )}

                  {!appliedReport && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        disabled={isApplying}
                        onClick={handleApplyImport}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        {isApplying ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                        <span>Confirmer l&apos;importation (Drafts)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
