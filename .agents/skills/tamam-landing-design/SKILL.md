---
name: tamam-landing-design
description: >-
  Unified Sovereign Editorial brand system for Tamam Workflow Studio (landing
  page + default workspace preset, EN/FR/AR RTL, light & dark modes).
---

# Tamam Brand & Design System — Sovereign Editorial

## 1. Art Direction & Unification
- **Concept**: Swiss-meets-Maghreb institutional monograph shared across the public landing page and the default `sovereign` app preset (while `corporate`, `microsoft`, `apple`, `sap` remain selectable).
- **Avoid**: Default SaaS blue/indigo, purple gradients, pill-badge stacks, uniform icon-square grids.
- **Brand Mark & Ornament**: Shared `T` (`Instrument Serif`) / `ت` (`Amiri`) monogram across landing & app header; restrained 1px `Rub el Hizb` SVG ornament (max 2 places in hero).

## 2. Unified Semantic Tokens (`[data-design-theme="sovereign"]` & `--ld-*`)
- **Light (default)**: `--bg-app: #F7F4EE`, `--bg-surface: #FFFFFF`, `--bg-surface-elevated: #EFECE4`, `--text-primary: #14181C`, `--text-secondary: #4A525D`, `--color-brand: #0F4C3A`, `--color-brand-fg: #FFFFFF`, `--color-accent-brass: #9A6B16`, `--border-subtle: #DED8CC`.
- **Dark**: `--bg-app: #0C1110`, `--bg-surface: #141B19`, `--bg-surface-elevated: #1C2623`, `--text-primary: #F4F1EA`, `--text-secondary: #A3AEA9`, `--color-brand: #2DD4A0`, `--color-brand-fg: #061A14`, `--color-accent-brass: #E2B45A`, `--border-subtle: #25322E`.
- **Rule**: Landing `--ld-*` tokens alias the app tokens; zero hardcoded hex in landing components.

## 3. Typography Split (Self-Hosted `@fontsource`)
- **Display (`.ty-display`, landing H1, dashboard welcome, empty states)**: `Instrument Serif` (Latin) / `IBM Plex Sans Arabic` 700 (Arabic for 375px–1440px legibility; `Amiri` 700 for short brand accents).
- **Dense UI, Tables & Forms**: `Plus Jakarta Sans` + `IBM Plex Sans` (Latin) / `IBM Plex Sans Arabic` (Arabic, loaded dynamically only when `language === 'ar'`).
- **IDs, SLAs & Logs**: `JetBrains Mono` / `IBM Plex Mono`.

## 4. Layout, Hero Canvas & RTL Rules
- **Hero Canvas**: Matches real Workflow Designer node cards (tinted header band, body, circular port handles, selected ring, stacked inspector on `< lg`), zero `truncate` on node labels, static under `prefers-reduced-motion`.
- **RTL & Mobile**: Logical Tailwind properties only (`ms-`, `me-`, `ps-`, `pe-`, `text-start`, `border-s`, `rtl:rotate-180`), `min-h-[44px]` touch targets, `375 / 768 / 1024 / 1440` breakpoints.
