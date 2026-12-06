import React from 'react';
import { CheckCircle2, Info } from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface ComparisonSectionProps {
  t: LandingTranslations['comparison'];
}

/**
 * Factual comparison vs Microsoft Power Automate.
 * Focuses on cloud dependency vs. on-premise / sovereign hosting in Algeria.
 */
export const ComparisonSection: React.FC<ComparisonSectionProps> = ({ t }) => {
  return (
    <section
      id="comparison"
      className="py-16 sm:py-24 bg-[var(--ld-surface)] text-[var(--ld-ink)] border-y border-[var(--ld-border)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="max-w-3xl mx-auto text-center space-y-3">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ld-brass)]">
            {t.eyebrow}
          </span>
          <h2
            className="ty-display text-2xl sm:text-4xl font-normal text-[var(--ld-ink)] tracking-tight"
            style={{ fontFamily: 'var(--ld-font-display)' }}
          >
            {t.title}
          </h2>
          <p className="text-sm sm:text-base text-[var(--ld-ink-muted)]">
            {t.subtitle}
          </p>
        </div>

        <div className="overflow-x-auto border border-[var(--ld-border)] bg-[var(--ld-bg)]">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="border-b border-[var(--ld-border)] bg-[var(--ld-surface-elevated)]">
                <th
                  scope="col"
                  className="py-4 px-5 text-xs sm:text-sm font-bold text-[var(--ld-ink)]"
                >
                  {t.columns.criterion}
                </th>
                <th
                  scope="col"
                  className="py-4 px-5 text-xs sm:text-sm font-bold text-[var(--ld-accent)] bg-[var(--ld-surface)] border-s border-[var(--ld-border)]"
                >
                  {t.columns.tamam}
                </th>
                <th
                  scope="col"
                  className="py-4 px-5 text-xs sm:text-sm font-bold text-[var(--ld-ink-muted)] border-s border-[var(--ld-border)]"
                >
                  {t.columns.competitor}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ld-border)]">
              {t.rows.map((row) => (
                <tr
                  key={row.criterion}
                  className="hover:bg-[var(--ld-surface-elevated)]/60 transition-colors"
                >
                  <th
                    scope="row"
                    className="py-4 px-5 text-xs sm:text-sm font-semibold text-[var(--ld-ink)] align-top"
                  >
                    {row.criterion}
                  </th>
                  <td className="py-4 px-5 text-xs sm:text-sm text-[var(--ld-ink)] bg-[var(--ld-surface)] border-s border-[var(--ld-border)] align-top">
                    <div className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-[var(--ld-accent)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{row.tamam}</span>
                    </div>
                  </td>
                  <td className="py-4 px-5 text-xs sm:text-sm text-[var(--ld-ink-muted)] border-s border-[var(--ld-border)] align-top">
                    {row.competitor}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="flex items-start gap-2 text-xs text-[var(--ld-ink-muted)] max-w-4xl mx-auto text-start">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-[var(--ld-brass)]" aria-hidden="true" />
          <span>{t.disclaimer}</span>
        </p>
      </div>
    </section>
  );
};
