import type { SupportedLanguage } from '../i18n/translations';

function parseEnvNumber(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export const LANDING_CONFIG = {
  /**
   * TODO: Set VITE_DEMO_URL in .env when deploying a separate demo environment.
   * Defaults to the built-in Demo Dashboard (/dashboard) showing system summary, users, pending tasks, and running workflows.
   */
  demoUrl: import.meta.env.VITE_DEMO_URL || '/dashboard',

  /**
   * TODO: Set VITE_PLATFORM_URL in .env if the authenticated app lives on another origin/path.
   * Defaults to /dashboard which reuses the existing ModeSelectorModal & JWT/OIDC auth flow.
   */
  platformUrl: import.meta.env.VITE_PLATFORM_URL || '/dashboard',

  /**
   * TODO: Set VITE_SITE_URL in .env (e.g. https://tamam.dz) for canonical/OG/sitemap URLs.
   */
  siteUrl: (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/+$/, '') || '',

  pricing: {
    // TODO: placeholder — set VITE_STARTER_PRICE_DZD before launch
    starterMonthlyDzd: parseEnvNumber(import.meta.env.VITE_STARTER_PRICE_DZD, 0),
    // TODO: placeholder — set VITE_PRO_PRICE_DZD before launch
    proMonthlyDzd: parseEnvNumber(import.meta.env.VITE_PRO_PRICE_DZD, 0),
    // TODO: placeholder — set VITE_ENTERPRISE_PRICE_DZD or leave empty for "Contact us"
    enterprisePriceDzd: (import.meta.env.VITE_ENTERPRISE_PRICE_DZD as string | undefined) || '',
    // TODO: placeholder — confirm annual discount percentage via VITE_ANNUAL_DISCOUNT_PERCENT
    annualDiscountPercent: parseEnvNumber(import.meta.env.VITE_ANNUAL_DISCOUNT_PERCENT, 20),
  },

  links: {
    // TODO: placeholder — replace with real documentation, contact, terms, and privacy URLs
    docs: import.meta.env.VITE_DOCS_URL || '#features',
    contact: import.meta.env.VITE_CONTACT_URL || 'mailto:contact@tamam-workflow.example',
    terms: import.meta.env.VITE_TERMS_URL || '#legal-terms',
    privacy: import.meta.env.VITE_PRIVACY_URL || '#legal-privacy',
  },
} as const;

export function getDiscountedMonthlyPrice(monthlyPrice: number, discountPercent: number): number {
  if (monthlyPrice <= 0) return 0;
  const clamped = Math.min(Math.max(discountPercent, 0), 90);
  return Math.round(monthlyPrice * (1 - clamped / 100));
}

/**
 * Formats a DZD price using Intl.NumberFormat per locale.
 * - en: "5,000 DZD"
 * - fr: "5 000 DA"
 * - ar: "5,000 د.ج" (Latin digits for B2B readability, د.ج symbol)
 */
export function formatDzdPrice(amountDzd: number, language: SupportedLanguage): string {
  const safeAmount = Number.isFinite(amountDzd) ? Math.max(0, Math.round(amountDzd)) : 0;

  if (language === 'fr') {
    const formatted = new Intl.NumberFormat('fr-FR', {
      maximumFractionDigits: 0,
    })
      .format(safeAmount)
      .replace(/[\u00A0\u202F]/g, ' ');
    return `${formatted} DA`;
  }

  if (language === 'ar') {
    const formatted = new Intl.NumberFormat('ar-DZ-u-nu-latn', {
      maximumFractionDigits: 0,
    }).format(safeAmount);
    return `${formatted} د.ج`;
  }

  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(safeAmount);
  return `${formatted} DZD`;
}
