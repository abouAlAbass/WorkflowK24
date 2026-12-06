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
      className="py-16 sm:py-24 bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Use Cases */}
        <div className="space-y-10">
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

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {t.items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111827] p-6 text-start space-y-3"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
                  <Briefcase className="w-3 h-3" aria-hidden="true" />
                  {item.sector}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Placeholder Testimonials */}
        <div className="space-y-6">
          <div className="text-center space-y-1.5">
            <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {t.testimonialsTitle}
            </h3>
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
              {t.testimonialsBadge}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.testimonials.map((item) => (
              <figure
                key={item.author}
                className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 p-6 text-start flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <Quote className="w-5 h-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <blockquote className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                </div>
                <figcaption className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    {item.author}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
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
