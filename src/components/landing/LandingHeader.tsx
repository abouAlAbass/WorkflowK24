import React, { useMemo, useState } from 'react';
import { Sun, Moon, Menu, X, ArrowRight } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import type { SupportedLanguage } from '../../i18n/translations';
import type { LandingTranslations } from '../../i18n/landing';

interface LandingHeaderProps {
  t: LandingTranslations['header'];
  onGetStarted: () => void;
}

const LANGUAGE_META: Record<SupportedLanguage, { code: SupportedLanguage; label: string; native: string }> = {
  en: { code: 'en', label: 'EN', native: 'English' },
  fr: { code: 'fr', label: 'FR', native: 'Français' },
  ar: { code: 'ar', label: 'AR', native: 'العربية' },
};

const BASE_ORDER: SupportedLanguage[] = ['en', 'fr', 'ar'];

export const LandingHeader: React.FC<LandingHeaderProps> = ({
  t,
  onGetStarted,
}) => {
  const { theme, toggleTheme, language, setLanguage } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const orderedLanguages = useMemo(() => {
    const rest = BASE_ORDER.filter((code) => code !== language);
    return [language, ...rest].map((code) => LANGUAGE_META[code]);
  }, [language]);

  const navLinks = [
    { href: '#features', label: t.nav.features },
    { href: '#how-it-works', label: t.nav.howItWorks },
    { href: '#integrations', label: t.nav.integrations },
    { href: '#pricing', label: t.nav.pricing },
    { href: '#faq', label: t.nav.faq },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--ld-border)] bg-[var(--ld-bg)]/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand Lockup */}
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 shrink-0 min-h-[44px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-accent)]"
        >
          <span
            aria-hidden="true"
            className="w-8 h-8 border border-[var(--ld-accent)] text-[var(--ld-accent)] flex items-center justify-center text-base font-bold"
            style={{
              fontFamily:
                language === 'ar' ? 'var(--ld-font-arabic-accent)' : 'var(--ld-font-display)',
            }}
          >
            {language === 'ar' ? 'ت' : 'T'}
          </span>
          <span className="text-xs sm:text-sm font-bold tracking-[0.12em] uppercase text-[var(--ld-ink)]">
            {t.brandName}{' '}
            <span className="font-medium text-[var(--ld-brass)] hidden sm:inline">
              {t.brandSub}
            </span>
          </span>
        </a>

        {/* Desktop Nav */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="min-h-[44px] inline-flex items-center text-[13px] font-medium text-[var(--ld-ink-muted)] hover:text-[var(--ld-ink)] transition-colors px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-accent)]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Compact Language + Theme Control & Single Primary CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:inline-flex items-center border border-[var(--ld-border)] bg-[var(--ld-surface)] min-h-[44px] px-1">
            <div role="group" aria-label={t.languageLabel} className="inline-flex items-center">
              {orderedLanguages.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    aria-pressed={active}
                    aria-label={lang.native}
                    className={`min-h-[36px] px-2.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-accent)] ${
                      active
                        ? 'bg-[var(--ld-surface-elevated)] text-[var(--ld-accent)]'
                        : 'text-[var(--ld-ink-muted)] hover:text-[var(--ld-ink)]'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className="w-px h-5 bg-[var(--ld-border)] mx-1"
            />

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.themeToggleLight : t.themeToggleDark}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center text-[var(--ld-ink-muted)] hover:text-[var(--ld-ink)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-accent)]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--ld-brass)]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onGetStarted}
            className="hidden sm:inline-flex items-center gap-2 px-4 min-h-[44px] text-xs sm:text-sm font-semibold bg-[var(--ld-accent)] hover:bg-[var(--ld-accent-hover)] text-[var(--ld-accent-fg)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-brass)]"
          >
            <span>{t.getStarted}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" aria-hidden="true" />
          </button>

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.closeMenu : t.openMenu}
            className="lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[var(--ld-border)] bg-[var(--ld-surface)] text-[var(--ld-ink)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-accent)]"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[var(--ld-border)] bg-[var(--ld-bg)] px-4 py-4 space-y-4">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] px-3 flex items-center text-sm font-medium text-[var(--ld-ink)] hover:bg-[var(--ld-surface-elevated)]"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center justify-between pt-3 border-t border-[var(--ld-border)]">
            <div className="inline-flex items-center gap-1">
              {orderedLanguages.map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  aria-pressed={language === lang.code}
                  className={`min-h-[44px] px-3 text-xs font-semibold cursor-pointer ${
                    language === lang.code
                      ? 'bg-[var(--ld-accent)] text-[var(--ld-accent-fg)]'
                      : 'border border-[var(--ld-border)] bg-[var(--ld-surface)] text-[var(--ld-ink-muted)]'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.themeToggleLight : t.themeToggleDark}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[var(--ld-border)] bg-[var(--ld-surface)] text-[var(--ld-ink)]"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[var(--ld-brass)]" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onGetStarted();
            }}
            className="w-full min-h-[44px] px-4 text-sm font-semibold bg-[var(--ld-accent)] text-[var(--ld-accent-fg)] text-center cursor-pointer"
          >
            {t.getStarted}
          </button>
        </div>
      )}
    </header>
  );
};
