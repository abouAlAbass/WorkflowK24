import React, { useEffect, useState } from 'react';
import {
  Play,
  ArrowRight,
  Zap,
  GitBranch,
  UserCheck,
  AlertTriangle,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import type { LandingTranslations } from '../../i18n/landing';

interface HeroSectionProps {
  t: LandingTranslations['hero'];
  onOpenDemo: () => void;
  onGetStarted: () => void;
}

/** 1px hairline Rub el Hizb geometric star ornament (used with restraint) */
const RubElHizbOrnament: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.25"
    className={className}
  >
    <rect x="5" y="5" width="14" height="14" />
    <rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)" />
  </svg>
);

function formatCountdown(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  t,
  onOpenDemo,
  onGetStarted,
}) => {
  const [activeNodeIndex, setActiveNodeIndex] = useState(2);
  const [slaSeconds, setSlaSeconds] = useState(3 * 3600 + 41 * 60 + 58);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const nodeTimer = window.setInterval(() => {
      setActiveNodeIndex((prev) => (prev + 1) % 4);
    }, 1800);

    const slaTimer = window.setInterval(() => {
      setSlaSeconds((prev) => (prev > 1 ? prev - 1 : 3 * 3600 + 41 * 60 + 58));
    }, 1000);

    return () => {
      window.clearInterval(nodeTimer);
      window.clearInterval(slaTimer);
    };
  }, []);

  const nodes = [
    {
      index: '01',
      title: t.canvas.nodes.trigger,
      sub: t.canvas.nodes.triggerSub,
      status: t.canvas.statusApproved,
      icon: Zap,
      isEscalated: false,
    },
    {
      index: '02',
      title: t.canvas.nodes.condition,
      sub: t.canvas.nodes.conditionSub,
      status: t.canvas.statusApproved,
      icon: GitBranch,
      isEscalated: false,
    },
    {
      index: '03',
      title: t.canvas.nodes.approval,
      sub: t.canvas.nodes.approvalSub,
      status: t.canvas.statusRunning,
      icon: UserCheck,
      isEscalated: false,
    },
    {
      index: '04',
      title: t.canvas.nodes.escalate,
      sub: t.canvas.nodes.escalateSub,
      status: t.canvas.statusEscalated,
      icon: AlertTriangle,
      isEscalated: true,
    },
  ];

  return (
    <section
      id="top"
      className="pt-8 pb-10 sm:pt-12 sm:pb-14 bg-[var(--ld-bg)] text-[var(--ld-ink)] border-b border-[var(--ld-border)]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
        {/* Asymmetric Editorial Top Lockup */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end text-start">
          <div className="lg:col-span-7 space-y-4">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ld-brass)]">
              <RubElHizbOrnament className="w-3.5 h-3.5 shrink-0" />
              <span>{t.eyebrow}</span>
            </p>

            <h1
              className="text-[clamp(2rem,4.4vw,3.85rem)] font-normal tracking-[-0.02em] leading-[1.12] text-[var(--ld-ink)]"
              style={{ fontFamily: 'var(--ld-font-display)' }}
            >
              {t.headline}
            </h1>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <p className="text-sm sm:text-base text-[var(--ld-ink-muted)] leading-relaxed">
              {t.subheadline}
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onGetStarted}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[var(--ld-accent)] hover:bg-[var(--ld-accent-hover)] text-[var(--ld-accent-fg)] font-semibold text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-brass)]"
              >
                <span>{t.ctaStart}</span>
                <ArrowRight className="w-4 h-4 rtl:rotate-180" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenDemo}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 border border-[var(--ld-ink)] bg-transparent hover:bg-[var(--ld-surface-elevated)] text-[var(--ld-ink)] font-semibold text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ld-accent)]"
              >
                <Play className="w-4 h-4 text-[var(--ld-accent)]" aria-hidden="true" />
                <span>{t.ctaDemo}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Near Full-Viewport Dark Obsidian Product Reveal */}
        <div
          aria-label={t.canvas.title}
          className="border border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-bg)] text-[var(--ld-canvas-ink)] shadow-2xl overflow-hidden"
        >
          {/* Top Studio Bar with Live SLA Countdown */}
          <div className="px-4 sm:px-5 py-3 border-b border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-panel)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <RubElHizbOrnament className="w-3.5 h-3.5 text-[var(--ld-canvas-brass)] shrink-0" />
              <span
                className="text-xs font-semibold text-[var(--ld-canvas-ink)] break-all"
                style={{ fontFamily: 'var(--ld-font-mono)' }}
              >
                {t.canvas.title}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[var(--ld-canvas-jade-bg)] text-[var(--ld-canvas-jade)] border border-[var(--ld-canvas-border)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--ld-canvas-jade)]" aria-hidden="true" />
                {t.canvas.statusRunning}
              </span>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[var(--ld-canvas-border)] text-[var(--ld-canvas-brass)]"
                style={{ fontFamily: 'var(--ld-font-mono)' }}
              >
                <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t.canvas.slaTimerLabel}: {formatCountdown(slaSeconds)}
                </span>
              </span>
            </div>
          </div>

          {/* Canvas + Stacked/Side Inspector */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Dotted Workflow Canvas */}
            <div
              dir="ltr"
              className="lg:col-span-8 p-5 sm:p-8 flex flex-col justify-center gap-6"
              style={{
                backgroundImage: 'radial-gradient(var(--ld-canvas-dot) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            >
              <div className="grid grid-cols-1 md:grid-cols-7 gap-3 md:gap-2 items-center">
                {nodes.map((node, idx) => {
                  const Icon = node.icon;
                  const isActive = activeNodeIndex === idx;
                  const isSelected = idx === 2;
                  return (
                    <React.Fragment key={node.index}>
                      <div
                        className={`relative md:col-span-1 rounded-xl border-2 bg-[var(--ld-canvas-surface)] transition-all ${
                          isSelected
                            ? 'border-[var(--ld-canvas-jade)] ring-4 ring-[var(--ld-canvas-jade-bg)]'
                            : isActive
                              ? 'border-[var(--ld-canvas-brass)] ld-node-active'
                              : 'border-[var(--ld-canvas-border)]'
                        }`}
                        style={{ minWidth: 0 }}
                      >
                        {/* Inbound & Outbound Connection Handles matching WorkflowCanvas */}
                        {idx > 0 && (
                          <span
                            aria-hidden="true"
                            className="hidden md:block absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[var(--ld-canvas-jade)] border-2 border-[var(--ld-canvas-bg)]"
                          />
                        )}
                        {idx < nodes.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="hidden md:block absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[var(--ld-canvas-brass)] border-2 border-[var(--ld-canvas-bg)]"
                          />
                        )}

                        {/* Node Header Band (matches ApprovalNode / StartNode) */}
                        <div className="px-3 py-2 border-b border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-panel)] rounded-t-[10px] flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`p-1 rounded-md shrink-0 ${
                                node.isEscalated
                                  ? 'bg-[var(--ld-canvas-brass-bg)] text-[var(--ld-canvas-brass)]'
                                  : 'bg-[var(--ld-canvas-jade-bg)] text-[var(--ld-canvas-jade)]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                            <span
                              className="text-[10px] font-bold uppercase tracking-wider text-[var(--ld-canvas-muted)]"
                              style={{ fontFamily: 'var(--ld-font-mono)' }}
                            >
                              {node.index}
                            </span>
                          </div>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="w-2 h-2 rounded-full bg-[var(--ld-canvas-brass)] shrink-0"
                            />
                          )}
                        </div>

                        {/* Node Body */}
                        <div className="p-3 space-y-2 text-start">
                          <div className="text-xs font-bold text-[var(--ld-canvas-ink)] leading-snug break-words">
                            {node.title}
                          </div>
                          <div className="text-[11px] text-[var(--ld-canvas-muted)] leading-snug break-words">
                            {node.sub}
                          </div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                              node.isEscalated || idx === 2
                                ? 'bg-[var(--ld-canvas-brass-bg)] text-[var(--ld-canvas-brass)]'
                                : 'bg-[var(--ld-canvas-jade-bg)] text-[var(--ld-canvas-jade)]'
                            }`}
                            style={{ fontFamily: 'var(--ld-font-mono)' }}
                          >
                            {node.status}
                          </span>
                        </div>
                      </div>

                      {idx < nodes.length - 1 && (
                        <div
                          aria-hidden="true"
                          className="hidden md:flex items-center relative h-0.5 bg-[var(--ld-canvas-border)] overflow-hidden"
                        >
                          <span className="ld-token-runner absolute top-0 start-0 w-4 h-full bg-[var(--ld-canvas-brass)]" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* Properties Side Panel (stacks under canvas on mobile) */}
            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-s border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-panel)] p-5 space-y-4 text-start">
              <div className="flex items-center justify-between border-b border-[var(--ld-canvas-border)] pb-3">
                <span
                  className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ld-canvas-brass)]"
                  style={{ fontFamily: 'var(--ld-font-mono)' }}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.canvas.inspector.header}
                </span>
                <span
                  className="text-[11px] text-[var(--ld-canvas-muted)]"
                  style={{ fontFamily: 'var(--ld-font-mono)' }}
                >
                  #node_03
                </span>
              </div>

              <div className="text-sm font-semibold text-[var(--ld-canvas-ink)]">
                {t.canvas.inspector.nodeName}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-2.5 border border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-surface)]">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ld-canvas-muted)]">
                    {t.canvas.inspector.assigneeLabel}
                  </div>
                  <div
                    className="text-xs font-semibold text-[var(--ld-canvas-ink)] mt-1"
                    style={{ fontFamily: 'var(--ld-font-mono)' }}
                  >
                    {t.canvas.inspector.assigneeValue}
                  </div>
                </div>

                <div className="p-2.5 border border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-surface)]">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ld-canvas-muted)]">
                    {t.canvas.inspector.slaLabel}
                  </div>
                  <div className="text-xs font-medium text-[var(--ld-canvas-ink)] mt-1">
                    {t.canvas.inspector.slaValue}
                  </div>
                </div>

                <div className="p-2.5 border border-[var(--ld-canvas-border)] bg-[var(--ld-canvas-surface)]">
                  <div className="text-[10px] uppercase tracking-wider text-[var(--ld-canvas-muted)]">
                    {t.canvas.inspector.escalationLabel}
                  </div>
                  <div className="text-xs font-medium text-[var(--ld-canvas-ink)] mt-1">
                    {t.canvas.inspector.escalationValue}
                  </div>
                </div>
              </div>

              <div className="pt-1 space-y-2">
                <div className="text-[10px] uppercase tracking-wider text-[var(--ld-canvas-muted)]">
                  {t.canvas.inspector.outcomesLabel}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1.5 text-xs font-semibold bg-[var(--ld-canvas-jade-bg)] text-[var(--ld-canvas-jade)] border border-[var(--ld-canvas-border)]">
                    {t.canvas.inspector.approveBtn}
                  </span>
                  <span className="px-3 py-1.5 text-xs font-semibold bg-[var(--ld-canvas-brass-bg)] text-[var(--ld-canvas-brass)] border border-[var(--ld-canvas-border)]">
                    {t.canvas.inspector.rejectBtn}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
};
