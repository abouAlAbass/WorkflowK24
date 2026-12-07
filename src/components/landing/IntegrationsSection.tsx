import React from 'react';
import {
  Globe,
  FileCode2,
  Webhook,
  Database,
  KeyRound,
  Mail,
  Layers,
  Package,
  AlertTriangle,
  CheckCircle2,
  Server,
} from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface IntegrationsSectionProps {
  t: LandingTranslations['integrations'];
}

const INTEGRATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  rest: Globe,
  soap: FileCode2,
  webhooks: Webhook,
  sql: Database,
  directory: KeyRound,
  smtp: Mail,
  erp: Layers,
  packages: Package,
};

export const IntegrationsSection: React.FC<IntegrationsSectionProps> = ({ t }) => {
  const { sharepointSpotlight } = t;

  return (
    <section
      id="integrations"
      className="py-16 sm:py-24 bg-[var(--ld-bg)] text-[var(--ld-ink)]"
    >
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

        {/* SharePoint On-Premise End-of-Support & Native Connector Suite Spotlight */}
        <article
          aria-labelledby="sharepoint-spotlight-title"
          className="border border-[var(--ld-border)] bg-[var(--ld-surface)] p-6 sm:p-8 text-start"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ld-accent)]">
                  <Server className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {sharepointSpotlight.eyebrow}
                </span>
              </div>

              <h3
                id="sharepoint-spotlight-title"
                className="ty-display text-xl sm:text-3xl font-normal text-[var(--ld-ink)] tracking-tight"
                style={{ fontFamily: 'var(--ld-font-display)' }}
              >
                {sharepointSpotlight.title}
              </h3>

              <p className="text-sm sm:text-base font-medium text-[var(--ld-ink)] leading-relaxed">
                {sharepointSpotlight.summary}
              </p>

              <div className="border-s-2 border-[var(--ld-brass)] bg-[var(--ld-surface-elevated)] ps-4 pe-4 py-3 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--ld-brass)]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{sharepointSpotlight.legacyLabel}</span>
                </div>
                <p className="text-xs sm:text-sm text-[var(--ld-ink-muted)] leading-relaxed">
                  {sharepointSpotlight.legacyDetail}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4 lg:border-s lg:border-[var(--ld-border)] lg:ps-8">
              <div className="flex flex-wrap gap-2">
                {sharepointSpotlight.versions.map((version) => (
                  <span
                    key={version}
                    className="px-2.5 py-1 text-xs font-semibold border border-[var(--ld-border)] bg-[var(--ld-surface-elevated)] text-[var(--ld-ink)]"
                  >
                    {version}
                  </span>
                ))}
              </div>

              <ul className="space-y-2.5">
                {sharepointSpotlight.capabilities.map((capability) => (
                  <li
                    key={capability}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--ld-ink)]"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[var(--ld-accent)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{capability}</span>
                  </li>
                ))}
              </ul>

              <p className="pt-3 border-t border-[var(--ld-border)] text-xs text-[var(--ld-ink-muted)] leading-relaxed">
                {sharepointSpotlight.noCloudBridgeNote}
              </p>
            </div>
          </div>
        </article>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.items.map((item) => {
            const Icon = INTEGRATION_ICONS[item.id] ?? Globe;
            return (
              <div
                key={item.id}
                className="border border-[var(--ld-border)] bg-[var(--ld-surface)] p-5 text-start space-y-3 hover:border-[var(--ld-accent)] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="p-2.5 border border-[var(--ld-border)] bg-[var(--ld-surface-elevated)] text-[var(--ld-accent)]">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 border border-[var(--ld-border)] bg-[var(--ld-surface-elevated)] text-[var(--ld-ink-muted)]">
                    {item.category}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[var(--ld-ink)]">
                  {item.name}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--ld-ink-muted)] leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
