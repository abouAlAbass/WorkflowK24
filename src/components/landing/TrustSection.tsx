import React from 'react';
import { Server, KeyRound, ShieldCheck, Lock, Database } from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface TrustSectionProps {
  t: LandingTranslations['trust'];
}

const TRUST_ICONS = {
  onprem: Server,
  sso: KeyRound,
  audit: ShieldCheck,
  encryption: Lock,
  database: Database,
} as const;

export const TrustSection: React.FC<TrustSectionProps> = ({ t }) => {
  return (
    <section
      aria-label={t.title}
      className="py-6 border-y border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F172A]/60"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <p className="text-center text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {t.title}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {t.items.map((item) => {
            const Icon = TRUST_ICONS[item.id];
            return (
              <div
                key={item.id}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-start"
              >
                <span className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.detail}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
