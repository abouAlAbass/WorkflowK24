import { useEffect, useRef, useState, useCallback } from 'react';
import type { NavigationTab } from '../types/workflow';
import type { SupportedLanguage } from '../i18n/translations';
import { useWorkflowStore } from './useWorkflowStore';
import { useTheme } from './useTheme';

const VALID_TABS: NavigationTab[] = [
  'dashboard',
  'portal',
  'designer',
  'smartforms',
  'instances',
  'smartobjects',
  'tasks',
  'analytics',
  'users',
  'settings'
];

export interface ParsedRoute {
  tab: NavigationTab;
  entityId?: string;
}

export type RouteResolution =
  | {
      isLanding: true;
      localizedLang?: SupportedLanguage;
      redirectTo?: string;
    }
  | {
      isLanding: false;
      tab: NavigationTab;
      entityId?: string;
      redirectTo?: string;
    };

export function resolvePathname(pathname: string): RouteResolution {
  const segments = pathname
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return { isLanding: true };
  }

  const first = segments[0].toLowerCase();

  if (first === 'home') {
    return { isLanding: true, redirectTo: '/' };
  }

  if (first === 'en' || first === 'fr' || first === 'ar') {
    return { isLanding: true, localizedLang: first };
  }

  if (first === 'app') {
    return { isLanding: false, tab: 'dashboard', redirectTo: '/dashboard' };
  }

  if (VALID_TABS.includes(first as NavigationTab)) {
    return {
      isLanding: false,
      tab: first as NavigationTab,
      entityId: segments[1] ? decodeURIComponent(segments[1]) : undefined
    };
  }

  return { isLanding: true, redirectTo: '/' };
}

export function isLandingPathname(pathname: string): boolean {
  return resolvePathname(pathname).isLanding;
}

export function parsePathname(pathname: string): ParsedRoute {
  const resolved = resolvePathname(pathname);
  if (!resolved.isLanding) {
    return { tab: resolved.tab, entityId: resolved.entityId };
  }
  return { tab: 'dashboard' };
}

export function buildPathForTab(tab: NavigationTab, entityId?: string): string {
  if (tab === 'dashboard' && !entityId) {
    return '/dashboard';
  }
  return entityId ? `/${tab}/${encodeURIComponent(entityId)}` : `/${tab}`;
}

export interface UrlRouterState {
  isLanding: boolean;
  navigateToWorkspace: (tab?: NavigationTab) => void;
  navigateToLanding: (lang?: SupportedLanguage) => void;
}

/**
 * Synchronizes browser URL paths (/, /home, /en, /fr, /ar, /app, /dashboard, /tasks/:id, etc.)
 * bidirectionally with Zustand navigation state using the HTML5 History API.
 */
export function useUrlRouter(): UrlRouterState {
  const currentTab = useWorkflowStore((s) => s.currentTab);
  const setCurrentTab = useWorkflowStore((s) => s.setCurrentTab);
  const savedWorkflows = useWorkflowStore((s) => s.savedWorkflows);
  const loadWorkflowFromDb = useWorkflowStore((s) => s.loadWorkflowFromDb);
  const { setLanguage } = useTheme();

  const [isLanding, setIsLanding] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    if (window.location.pathname === '/login/callback') return false;
    return isLandingPathname(window.location.pathname);
  });

  const initializedRef = useRef(false);
  const suppressNextPushRef = useRef(false);

  const applyCurrentLocation = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.location.pathname === '/login/callback') {
      setIsLanding(false);
      return;
    }

    const resolved = resolvePathname(window.location.pathname);

    if (resolved.redirectTo && window.location.pathname !== resolved.redirectTo) {
      window.history.replaceState({}, '', resolved.redirectTo);
    }

    if (resolved.isLanding) {
      setIsLanding(true);
      if (resolved.localizedLang) {
        setLanguage(resolved.localizedLang);
      }
      return;
    }

    setIsLanding(false);
    suppressNextPushRef.current = true;
    setCurrentTab(resolved.tab);

    if (resolved.tab === 'designer' && resolved.entityId && typeof loadWorkflowFromDb === 'function') {
      const matched = savedWorkflows.find((w) => w.id === resolved.entityId);
      if (matched) {
        loadWorkflowFromDb(matched.id);
      }
    }
  }, [setCurrentTab, savedWorkflows, loadWorkflowFromDb, setLanguage]);

  // 1. Hydrate initial route on mount + listen to browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (!initializedRef.current) {
      initializedRef.current = true;
      applyCurrentLocation();
    }

    const handlePopState = () => {
      applyCurrentLocation();
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyCurrentLocation]);

  // 2. Push clean URL whenever currentTab changes inside the workspace
  useEffect(() => {
    if (typeof window === 'undefined' || !initializedRef.current || isLanding) return;

    if (suppressNextPushRef.current) {
      suppressNextPushRef.current = false;
      return;
    }

    const resolved = resolvePathname(window.location.pathname);
    if (resolved.isLanding || resolved.tab !== currentTab) {
      const targetPath = buildPathForTab(currentTab);
      window.history.pushState({ tab: currentTab }, '', targetPath);
    }
  }, [currentTab, isLanding]);

  const navigateToWorkspace = useCallback(
    (tab: NavigationTab = 'dashboard') => {
      const targetPath = buildPathForTab(tab);
      if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
        window.history.pushState({ tab }, '', targetPath);
      }
      suppressNextPushRef.current = true;
      setIsLanding(false);
      setCurrentTab(tab);
    },
    [setCurrentTab]
  );

  const navigateToLanding = useCallback((lang?: SupportedLanguage) => {
    const targetPath = lang ? `/${lang}` : '/';
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({ landing: true }, '', targetPath);
    }
    if (lang) {
      setLanguage(lang);
    }
    setIsLanding(true);
  }, [setLanguage]);

  return { isLanding, navigateToWorkspace, navigateToLanding };
}
