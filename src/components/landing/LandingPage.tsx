import React, { useEffect } from 'react';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import { useTheme } from '../../hooks/useTheme';
import { landingTranslations } from '../../i18n/landing';
import { LANDING_CONFIG } from '../../config/landingConfig';
import { repositoryManager } from '../../services/repositoryManager';
import { useWorkflowStore } from '../../hooks/useWorkflowStore';
import type { NavigationTab } from '../../types/workflow';
import { LandingHeader } from './LandingHeader';
import { HeroSection } from './HeroSection';
import { TrustSection } from './TrustSection';
import { FeaturesSection } from './FeaturesSection';
import { HowItWorksSection } from './HowItWorksSection';
import { IntegrationsSection } from './IntegrationsSection';
import { ComparisonSection } from './ComparisonSection';
import { PricingSection } from './PricingSection';
import { UseCasesSection } from './UseCasesSection';
import { FaqSection } from './FaqSection';
import { LandingFooter } from './LandingFooter';
import { ModeSelectorModal } from '../modals/ModeSelectorModal';

interface LandingPageProps {
  onNavigateToWorkspace: (tab?: NavigationTab) => void;
}

function upsertMetaTag(attrName: 'name' | 'property', attrValue: string, content: string): void {
  if (typeof document === 'undefined' || !document.head) return;
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLinkTag(rel: string, href: string, hreflang?: string): void {
  if (typeof document === 'undefined' || !document.head) return;
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.head.querySelector(selector) as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigateToWorkspace }) => {
  const { language, direction, designTheme } = useTheme();
  const isModeModalOpen = useWorkflowStore((s) => s.isModeModalOpen);
  const openModeModal = useWorkflowStore((s) => s.openModeModal);
  const closeModeModal = useWorkflowStore((s) => s.closeModeModal);
  const t = landingTranslations[language];

  // Client-side SEO metadata, canonical (/), hreflang, and JSON-LD structured data
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = t.seo.title;
    upsertMetaTag('name', 'description', t.seo.description);
    upsertMetaTag('property', 'og:title', t.seo.ogTitle);
    upsertMetaTag('property', 'og:description', t.seo.ogDescription);
    upsertMetaTag('property', 'og:type', 'website');

    const baseUrl =
      LANDING_CONFIG.siteUrl || (typeof window !== 'undefined' ? window.location.origin : '');
    if (baseUrl) {
      upsertLinkTag('canonical', `${baseUrl}/`);
      upsertLinkTag('alternate', `${baseUrl}/en`, 'en');
      upsertLinkTag('alternate', `${baseUrl}/fr`, 'fr');
      upsertLinkTag('alternate', `${baseUrl}/ar`, 'ar');
      upsertLinkTag('alternate', `${baseUrl}/`, 'x-default');
    }

    const ldId = 'tamam-landing-jsonld';
    let scriptEl = document.head.querySelector(`script#${ldId}`) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = ldId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Tamam Workflow Studio',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Docker, Linux, Windows',
      description: t.seo.description,
      inLanguage: ['en', 'fr', 'ar'],
      offers: {
        '@type': 'Offer',
        priceCurrency: 'DZD',
        price: String(LANDING_CONFIG.pricing.starterMonthlyDzd),
      },
    });
  }, [t, language]);

  const handleOpenDemo = () => {
    const demoUrl = LANDING_CONFIG.demoUrl;
    if (demoUrl.startsWith('http://') || demoUrl.startsWith('https://')) {
      window.location.assign(demoUrl);
      return;
    }
    repositoryManager.setMode('demo');
    closeModeModal();
    onNavigateToWorkspace('dashboard');
  };

  const handleGetStarted = () => {
    const platformUrl = LANDING_CONFIG.platformUrl;
    if (platformUrl.startsWith('http://') || platformUrl.startsWith('https://')) {
      window.location.assign(platformUrl);
      return;
    }
    openModeModal();
  };

  return (
    <div
      dir={direction}
      data-design-theme={designTheme}
      data-landing-theme="sovereign-editorial"
      className="min-h-screen flex flex-col bg-[var(--ld-bg)] text-[var(--ld-ink)] antialiased"
      style={{ fontFamily: 'var(--ld-font-body)' }}
    >
      <LandingHeader
        t={t.header}
        onGetStarted={handleGetStarted}
      />

      <main className="flex-1">
        <HeroSection
          t={t.hero}
          onOpenDemo={handleOpenDemo}
          onGetStarted={handleGetStarted}
        />
        <TrustSection t={t.trust} />
        <FeaturesSection t={t.features} />
        <HowItWorksSection t={t.howItWorks} />
        <IntegrationsSection t={t.integrations} />
        <ComparisonSection t={t.comparison} />
        <PricingSection
          t={t.pricing}
          language={language}
          onGetStarted={handleGetStarted}
        />
        <UseCasesSection t={t.useCases} />
        <FaqSection t={t.faq} />
      </main>

      <LandingFooter
        t={t.footer}
        onOpenDemo={handleOpenDemo}
        onGetStarted={handleGetStarted}
      />

      <ModeSelectorModal
        isOpen={isModeModalOpen}
        onClose={closeModeModal}
        onApplied={() => onNavigateToWorkspace('dashboard')}
        canDismiss={true}
      />
    </div>
  );
};
