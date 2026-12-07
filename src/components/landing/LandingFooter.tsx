import React from 'react';
import { Workflow, Play, ArrowRight } from 'lucide-react';
import { LANDING_CONFIG } from '../../config/landingConfig';
import type { LandingTranslations } from '../../i18n/landing';

interface LandingFooterProps {
  t: LandingTranslations['footer'];
  onOpenDemo: () => void;
  onGetStarted: () => void;
}

function resolvePlaceholderHref(rawHref: string): string {
  switch (rawHref) {
    case '__DEMO_URL__':
      return LANDING_CONFIG.demoUrl;
    case '__DOCS_URL__':
      return LANDING_CONFIG.links.docs;
    case '__CONTACT_URL__':
      return LANDING_CONFIG.links.contact;
    case '__TERMS_URL__':
      return LANDING_CONFIG.links.terms;
    case '__PRIVACY_URL__':
      return LANDING_CONFIG.links.privacy;
    default:
      return rawHref;
  }
}

function renderBrandSignature(signature: string): React.ReactNode {
  const token = 'تمام';
  if (!signature.includes(`(${token})`)) {
    return signature;
  }

  const idx = signature.indexOf(token);
  return (
    <>
      {signature.slice(0, idx)}
      <span
        lang="ar"
        dir="rtl"
        className="not-italic font-medium text-[var(--ld-canvas-brass)]"
      >
        {token}
      </span>
      {signature.slice(idx + token.length)}
    </>
  );
}

export const LandingFooter: React.FC<LandingFooterProps> = ({
  t,
  onOpenDemo,
  onGetStarted,
}) => {
  const columns = [t.columns.product, t.columns.resources, t.columns.legal];

  return (
    <footer className="bg-slate-900 dark:bg-[#060911] text-slate-300">
      {/* Final CTA Banner */}
      <div className="border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 text-center space-y-6">
          <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            {t.ctaTitle}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto">
            {t.ctaSubtitle}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenDemo}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm shadow-lg shadow-blue-600/25 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              <span>{t.ctaDemo}</span>
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              <span>{t.ctaStart}</span>
              <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8 text-start">
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <Workflow className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-extrabold text-white tracking-wide">
              TAMAM <span className="text-blue-400 font-semibold">WORKFLOW STUDIO</span>
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
            {t.brandDesc}
          </p>
        </div>

        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
          {columns.map((col) => (
            <div key={col.title} className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                {col.title}
              </h3>
              <ul className="space-y-2">
                {col.links.map((link) => {
                  const href = resolvePlaceholderHref(link.href);
                  const isDemoLink = link.href === '__DEMO_URL__' && !href.startsWith('http');
                  return (
                    <li key={link.label}>
                      {isDemoLink ? (
                        <button
                          type="button"
                          onClick={onOpenDemo}
                          className="text-xs sm:text-sm text-slate-400 hover:text-white transition-colors cursor-pointer text-start"
                        >
                          {link.label}
                        </button>
                      ) : (
                        <a
                          href={href}
                          className="text-xs sm:text-sm text-slate-400 hover:text-white transition-colors"
                        >
                          {link.label}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Brand Signature */}
      <div className="border-t border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-start">
          <p
            data-testid="landing-brand-signature"
            className="border-s-2 border-[var(--ld-canvas-brass)]/60 ps-3.5 text-xs sm:text-[13px] leading-relaxed text-slate-300/90 max-w-3xl italic rtl:not-italic"
          >
            {renderBrandSignature(t.brandSignature)}
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-5 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
        {t.copyright}
      </div>
    </footer>
  );
};
