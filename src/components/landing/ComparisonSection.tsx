import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface ComparisonSectionProps {
  t: LandingTranslations['comparison'];
}

/**
 * Factual comparison vs Nintex K2.
 * TODO: to validate — verify all Nintex K2 licensing, RTL, and on-premise claims against
 * current Nintex K2 Five / Cloud contract terms before public launch.
 */
export const ComparisonSection: React.FC<ComparisonSectionProps> = ({ t }) => {
  return (
    <section
      id="comparison"
      className="py-16 sm:py-24 bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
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

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <table className="w-full text-start border-collapse bg-white dark:bg-[#111827]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80">
                <th scope="col" className="py-4 px-5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                  {t.columns.criterion}
                </th>
                <th scope="col" className="py-4 px-5 text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/30">
                  {t.columns.tamam}
                </th>
                <th scope="col" className="py-4 px-5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
                  {t.columns.k2}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {t.rows.map((row) => (
                <tr key={row.criterion} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <th scope="row" className="py-4 px-5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white align-top">
                    {row.criterion}
                  </th>
                  <td className="py-4 px-5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 bg-blue-50/30 dark:bg-blue-950/15 align-top">
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{row.tamam}</span>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 align-top">
                    {row.k2}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400 max-w-4xl mx-auto text-start">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.disclaimer}</span>
        </p>
      </div>
    </section>
  );
};
