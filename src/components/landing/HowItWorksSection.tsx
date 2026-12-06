import React from 'react';
import type { LandingTranslations } from '../../i18n/landing';

interface HowItWorksSectionProps {
  t: LandingTranslations['howItWorks'];
}

export const HowItWorksSection: React.FC<HowItWorksSectionProps> = ({ t }) => {
  return (
    <section
      id="how-it-works"
      className="py-16 sm:py-24 bg-white dark:bg-[#0F172A] border-y border-slate-200 dark:border-slate-800"
    >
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

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.steps.map((step) => (
            <li
              key={step.step}
              className="relative rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#111827] p-6 text-start space-y-3"
            >
              <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-600 text-white font-mono text-sm font-bold shadow-sm">
                {step.step}
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};
