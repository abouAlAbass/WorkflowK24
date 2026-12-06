import React from 'react';
import {
  Globe,
  FileCode2,
  Webhook,
  Database,
  KeyRound,
  Mail,
  Layers,
  Package,
} from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface IntegrationsSectionProps {
  t: LandingTranslations['integrations'];
}

const INTEGRATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  rest: Globe,
  soap: FileCode2,
  webhooks: Webhook,
  sql: Database,
  directory: KeyRound,
  smtp: Mail,
  erp: Layers,
  packages: Package,
};

export const IntegrationsSection: React.FC<IntegrationsSectionProps> = ({ t }) => {
  return (
    <section id="integrations" className="py-16 sm:py-24 bg-slate-50 dark:bg-[#0B0F19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {t.eyebrow}
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t.title}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            {t.subtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.items.map((item) => {
            const Icon = INTEGRATION_ICONS[item.id] ?? Globe;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start space-y-3 hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {item.category}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {item.name}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
