import React from 'react';
import { Database, LayoutGrid, Workflow, Inbox, Check, Layers } from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface FeaturesSectionProps {
  t: LandingTranslations['features'];
}

const FEATURE_ICONS = {
  objects: Database,
  forms: LayoutGrid,
  engine: Workflow,
  tasks: Inbox,
} as const;

export const FeaturesSection: React.FC<FeaturesSectionProps> = ({ t }) => {
  return (
    <section id="features" className="py-16 sm:py-24 bg-[var(--ld-bg)] text-[var(--ld-ink)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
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

        {/* Standalone End-to-End Business System Key Message */}
        <div className="max-w-4xl mx-auto border border-[var(--ld-border)] border-s-2 border-s-[var(--ld-brass)] bg-[var(--ld-surface)] ps-5 pe-5 py-4 text-start flex items-start gap-3">
          <Layers className="w-5 h-5 text-[var(--ld-accent)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm sm:text-base font-medium text-[var(--ld-ink)] leading-relaxed">
            {t.standaloneMessage}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.items.map((item) => {
            const Icon = FEATURE_ICONS[item.id];
            return (
              <article
                key={item.id}
                className="border border-[var(--ld-border)] bg-[var(--ld-surface)] p-6 sm:p-8 text-start space-y-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="p-3 bg-[var(--ld-surface-elevated)] text-[var(--ld-accent)] border border-[var(--ld-border)]">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <span className="px-2.5 py-1 text-[11px] font-semibold bg-[var(--ld-surface-elevated)] text-[var(--ld-ink-muted)] border border-[var(--ld-border)]">
                    {item.tag}
                  </span>
                </div>

                <div className="space-y-2">
                  <h3 className="text-lg sm:text-xl font-bold text-[var(--ld-ink)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--ld-ink-muted)] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <ul className="space-y-2.5 pt-3 border-t border-[var(--ld-border)]">
                  {item.bullets.map((bullet) => (
                    <li
                      key={bullet}
                      className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--ld-ink)]"
                    >
                      <Check
                        className="w-4 h-4 text-[var(--ld-accent)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
