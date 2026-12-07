import React from 'react';
import { Briefcase, Quote } from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface UseCasesSectionProps {
  t: LandingTranslations['useCases'];
}

export const UseCasesSection: React.FC<UseCasesSectionProps> = ({ t }) => {
  return (
    <section
      id="use-cases"
      className="py-16 sm:py-24 bg-[var(--ld-surface)] text-[var(--ld-ink)] border-y border-[var(--ld-border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Use Cases */}
        <div className="space-y-10">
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.items.map((item) => (
              <div
                key={item.id}
                className="border border-[var(--ld-border)] bg-[var(--ld-bg)] p-6 text-start space-y-3"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 bg-[var(--ld-surface-elevated)] text-[var(--ld-accent)] border border-[var(--ld-border)]">
                  <Briefcase className="w-3 h-3" aria-hidden="true" />
                  {item.sector}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[var(--ld-ink)]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ld-ink-muted)] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Placeholder Testimonials */}
        <div className="space-y-6">
          <div className="text-center space-y-1.5">
            <h3
              className="ty-display text-xl sm:text-2xl font-normal text-[var(--ld-ink)]"
              style={{ fontFamily: 'var(--ld-font-display)' }}
            >
              {t.testimonialsTitle}
            </h3>
            <p className="text-xs font-medium text-[var(--ld-brass)]">
              {t.testimonialsBadge}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.testimonials.map((item) => (
              <figure
                key={item.author}
                className="border border-dashed border-[var(--ld-border)] bg-[var(--ld-bg)] p-6 text-start flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <Quote className="w-5 h-5 text-[var(--ld-brass)]" aria-hidden="true" />
                  <blockquote className="text-sm text-[var(--ld-ink)] leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                </div>
                <figcaption className="pt-3 border-t border-[var(--ld-border)]">
                  <div className="text-xs font-bold text-[var(--ld-ink)]">
                    {item.author}
                  </div>
                  <div className="text-[11px] text-[var(--ld-ink-muted)]">
                    {item.role} · {item.organization}
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
