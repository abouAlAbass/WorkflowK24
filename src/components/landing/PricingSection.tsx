import React, { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import {
  LANDING_CONFIG,
  formatDzdPrice,
  getDiscountedMonthlyPrice,
} from '../../config/landingConfig';
import type { SupportedLanguage } from '../../i18n/translations';
import type { LandingTranslations } from '../../i18n/landing';

interface PricingSectionProps {
  t: LandingTranslations['pricing'];
  language: SupportedLanguage;
  onGetStarted: () => void;
}

export const PricingSection: React.FC<PricingSectionProps> = ({
  t,
  language,
  onGetStarted,
}) => {
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('annual');
  const discount = LANDING_CONFIG.pricing.annualDiscountPercent;

  const getPlanPriceLabel = (planId: 'starter' | 'pro' | 'enterprise'): string => {
    if (planId === 'enterprise') {
      return LANDING_CONFIG.pricing.enterprisePriceDzd || t.contactUs;
    }
    const baseMonthly =
      planId === 'starter'
        ? LANDING_CONFIG.pricing.starterMonthlyDzd
        : LANDING_CONFIG.pricing.proMonthlyDzd;

    const effective =
      billingCycle === 'annual'
        ? getDiscountedMonthlyPrice(baseMonthly, discount)
        : baseMonthly;

    return formatDzdPrice(effective, language);
  };

  return (
    <section id="pricing" className="py-16 sm:py-24 bg-slate-50 dark:bg-[#0B0F19]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header & Billing Toggle */}
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {t.eyebrow}
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {t.title}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
            {t.subtitle}
          </p>

          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              aria-pressed={billingCycle === 'monthly'}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.monthly}
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              aria-pressed={billingCycle === 'annual'}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                billingCycle === 'annual'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{t.annual}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                {t.saveLabel} {discount}%
              </span>
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {t.plans.map((plan) => {
            const isEnterprise = plan.id === 'enterprise';
            const priceText = getPlanPriceLabel(plan.id);
            const isContact = isEnterprise && !LANDING_CONFIG.pricing.enterprisePriceDzd;

            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-2xl p-6 sm:p-8 text-start transition-shadow ${
                  plan.highlighted
                    ? 'border-2 border-blue-600 dark:border-blue-500 bg-white dark:bg-[#111827] shadow-xl shadow-blue-600/10'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-sm'
                }`}
              >
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                      {plan.name}
                    </h3>
                    {plan.badge && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 min-h-[2.75rem]">
                    {plan.description}
                  </p>

                  <div className="pt-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                        {priceText}
                      </span>
                      {!isContact && (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {t.perMonth}
                        </span>
                      )}
                    </div>
                    {!isContact && billingCycle === 'annual' && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mt-1">
                        {t.billedAnnually}
                      </p>
                    )}
                  </div>

                  <ul className="space-y-3">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                      >
                        <Check
                          className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-8">
                  {isEnterprise ? (
                    <a
                      href={LANDING_CONFIG.links.contact}
                      className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-sm font-semibold transition-colors"
                    >
                      <span>{plan.cta}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={onGetStarted}
                      className={`w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                        plan.highlighted
                          ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-sm'
                          : 'bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white'
                      }`}
                    >
                      <span>{plan.cta}</span>
                      <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Feature Comparison Table */}
        <div className="space-y-4">
          <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white text-center">
            {t.comparisonTitle}
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70">
                  <th scope="col" className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.comparisonHeaders.feature}
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.comparisonHeaders.starter}
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-bold text-blue-600 dark:text-blue-400">
                    {t.comparisonHeaders.pro}
                  </th>
                  <th scope="col" className="py-3.5 px-5 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {t.comparisonHeaders.enterprise}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {t.comparisonRows.map((row) => (
                  <tr key={row.feature}>
                    <th scope="row" className="py-3.5 px-5 text-xs sm:text-sm font-medium text-slate-900 dark:text-white">
                      {row.feature}
                    </th>
                    <td className="py-3.5 px-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {row.starter}
                    </td>
                    <td className="py-3.5 px-5 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                      {row.pro}
                    </td>
                    <td className="py-3.5 px-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                      {row.enterprise}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pricing FAQ */}
        <div className="max-w-4xl mx-auto space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white text-center">
            {t.pricingFaqTitle}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {t.pricingFaqItems.map((item) => (
              <div
                key={item.question}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 text-start space-y-2"
              >
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {item.question}
                </h4>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
