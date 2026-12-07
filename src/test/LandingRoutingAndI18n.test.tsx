import { describe, it, expect, beforeEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { resolvePathname, isLandingPathname } from '../hooks/useUrlRouter';
import { detectBrowserLanguage, resolveInitialLanguage, resetThemeDefaults } from '../hooks/useTheme';
import { formatDzdPrice, getDiscountedMonthlyPrice } from '../config/landingConfig';
import { LandingPage } from '../components/landing/LandingPage';
import { App } from '../App';

describe('Landing Routing, i18n, Pricing & Modal Suppression', () => {
  beforeEach(() => {
    localStorage.clear();
    resetThemeDefaults();
    window.history.replaceState({}, '', '/');
  });

  it('resolves landing, alias, localized, and workspace routes accurately', () => {
    expect(resolvePathname('/')).toEqual({ isLanding: true });
    expect(resolvePathname('/home')).toEqual({ isLanding: true, redirectTo: '/' });
    expect(resolvePathname('/en')).toEqual({ isLanding: true, localizedLang: 'en' });
    expect(resolvePathname('/fr')).toEqual({ isLanding: true, localizedLang: 'fr' });
    expect(resolvePathname('/ar')).toEqual({ isLanding: true, localizedLang: 'ar' });
    expect(resolvePathname('/app')).toEqual({
      isLanding: false,
      tab: 'dashboard',
      redirectTo: '/dashboard',
    });
    expect(resolvePathname('/dashboard')).toEqual({
      isLanding: false,
      tab: 'dashboard',
      entityId: undefined,
    });
    expect(resolvePathname('/designer/wf-123')).toEqual({
      isLanding: false,
      tab: 'designer',
      entityId: 'wf-123',
    });

    expect(isLandingPathname('/')).toBe(true);
    expect(isLandingPathname('/home')).toBe(true);
    expect(isLandingPathname('/ar')).toBe(true);
    expect(isLandingPathname('/dashboard')).toBe(false);
    expect(isLandingPathname('/app')).toBe(false);
  });

  it('detects browser language without overriding saved localStorage preference', () => {
    const langSpy = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['ar-DZ', 'fr-FR']);
    expect(detectBrowserLanguage()).toBe('ar');
    expect(resolveInitialLanguage()).toBe('ar');

    localStorage.setItem('tamam_language', 'fr');
    expect(resolveInitialLanguage()).toBe('fr');
    langSpy.mockRestore();
  });

  it('formats DZD prices per locale with Latin digits for Arabic and applies discount', () => {
    expect(formatDzdPrice(5000, 'en')).toBe('5,000 DZD');
    expect(formatDzdPrice(5000, 'fr')).toBe('5 000 DA');
    expect(formatDzdPrice(5000, 'ar')).toBe('5.000 د.ج');
    expect(getDiscountedMonthlyPrice(10000, 20)).toBe(8000);
  });

  it('renders LandingPage on / without auto-opening ModeSelectorModal', () => {
    window.history.replaceState({}, '', '/');
    render(<App />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('redirects /home to / and /ar sets Arabic RTL direction', () => {
    window.history.replaceState({}, '', '/home');
    render(<App />);
    expect(window.location.pathname).toBe('/');

    window.history.replaceState({}, '', '/ar');
    render(<App />);
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
  });

  it('switches languages in LandingPage and updates dir and copy', () => {
    const onNavigate = vi.fn();
    const { container } = render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    // Switch to French
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(container.firstChild).toHaveAttribute('dir', 'ltr');
    expect(screen.getByText(/Divisez vos délais de validation par 4/i)).toBeInTheDocument();

    // Switch to Arabic and verify active locale appears first in language switcher
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(container.firstChild).toHaveAttribute('dir', 'rtl');
    expect(screen.getByText(/قلّص آجال الموافقات من أسابيع إلى ساعات/i)).toBeInTheDocument();

    const langGroup = screen.getByRole('group', { name: /اختر اللغة/i });
    const langButtons = langGroup.querySelectorAll('button');
    expect(langButtons[0]).toHaveTextContent('AR');
  });

  it('opens Demo Dashboard on View demo click and opens Runtime/Login modal on Get started click', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    // Clicking View live demo goes directly to dashboard in demo mode
    fireEvent.click(screen.getAllByRole('button', { name: /View live demo/i })[0]);
    expect(onNavigate).toHaveBeenCalledWith('dashboard');

    // Clicking Get started opens the Runtime & Login modal right on the landing page
    fireEvent.click(screen.getAllByRole('button', { name: /Get started/i })[0]);
    expect(screen.getByText(/Select Runtime Mode/i)).toBeInTheDocument();
  });

  it('scopes workspace-scroll-lock class to workspace routes and removes it on landing routes', () => {
    window.history.replaceState({}, '', '/');
    const { unmount } = render(<App />);
    expect(document.documentElement.classList.contains('workspace-scroll-lock')).toBe(false);
    unmount();

    window.history.replaceState({}, '', '/dashboard');
    const workspaceRender = render(<App />);
    expect(document.documentElement.classList.contains('workspace-scroll-lock')).toBe(true);
    workspaceRender.unmount();
    expect(document.documentElement.classList.contains('workspace-scroll-lock')).toBe(false);
  });

  it('renders Microsoft Power Automate comparison across EN, FR, and AR (RTL)', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    expect(
      screen.getByText(/Tamam Workflow Studio vs\. Microsoft Power Automate/i)
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/On-Premises Data Gateways/i).length
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(
      screen.getByText(/Tamam Workflow Studio vs Microsoft Power Automate/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(
      screen.getByText(/Tamam Workflow Studio مقابل Microsoft Power Automate/i)
    ).toBeInTheDocument();
  });

  it('does not pre-fill or expose default user passwords in ModeSelectorModal', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    fireEvent.click(screen.getAllByRole('button', { name: /Get started/i })[0]);
    fireEvent.click(screen.getByText(/Connected Mode \(Live API\)/i));

    const emailInput = screen.getByLabelText(/Email/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/Password/i) as HTMLInputElement;
    expect(emailInput.value).toBe('');
    expect(passwordInput.value).toBe('');
    expect(screen.queryByText(/Preset accounts/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Principal Admin/i)).not.toBeInTheDocument();
  });

  it('highlights SharePoint On-Premise end-of-support and native 2016/2019/SE connectors across EN, FR, and AR', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    // EN
    expect(
      screen.getByText(/SharePoint On-Premise Workflows are out of support\. Tamam takes over with rich native connectors for SharePoint 2016, 2019, and Subscription Edition \(SE\)\./i)
    ).toBeInTheDocument();
    expect(screen.getByText('SharePoint Server 2016')).toBeInTheDocument();
    expect(screen.getByText('SharePoint Server 2019')).toBeInTheDocument();
    expect(screen.getByText('SharePoint Server Subscription Edition (SE)')).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /How does Tamam replace retired SharePoint 2010\/2013 workflows and SharePoint Designer\?/i,
      })
    ).toBeInTheDocument();

    // FR
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(
      screen.getByText(/Les workflows SharePoint On-Premise n'ont plus de support\. Tamam prend le relais avec une suite complète de connecteurs natifs pour SharePoint 2016, 2019 et Subscription Edition \(SE\)\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /Comment Tamam remplace-t-il les workflows SharePoint 2010\/2013 et SharePoint Designer \?/i,
      })
    ).toBeInTheDocument();

    // AR
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(
      screen.getByText(/انتهى الدعم الرسمي لمحركات سير عمل SharePoint المحلية\. يوفّر تمام البديل الجاهز مع موصلات أصلية متكاملة لـ SharePoint 2016 و2019 وSubscription Edition \(SE\)\./i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', {
        name: /كيف يعوّض تمام محركات سير عمل SharePoint 2010\/2013 وSharePoint Designer المتوقفة؟/i,
      })
    ).toBeInTheDocument();
  });

  it('emphasizes standalone end-to-end business systems with Tamam Forms and Tamam Objects across EN, FR, and AR', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    // EN
    expect(
      screen.getByText(
        'More than an approval engine: build and run complete business systems end-to-end with Tamam Forms and Tamam Objects.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Tamam Objects (Entities & Data Models)')).toBeInTheDocument();
    expect(screen.getByText('Tamam Forms (Dynamic Forms & Views)')).toBeInTheDocument();
    expect(screen.getByText('Bespoke Departmental Mini-ERPs')).toBeInTheDocument();

    // FR
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(
      screen.getByText(
        "Bien plus qu'un moteur de validation : faites tourner tout un système métier de bout en bout grâce à Tamam Forms et Tamam Objects."
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Tamam Objects (Entités & Modèles)')).toBeInTheDocument();
    expect(screen.getByText('Tamam Forms (Formulaires & Vues)')).toBeInTheDocument();
    expect(screen.getByText('Mini-ERP Départementaux Sur Mesure')).toBeInTheDocument();

    // AR
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    expect(
      screen.getByText(
        'أكثر من مجرد محرك موافقات: شغّل نظام عمل متكاملاً من البداية إلى النهاية بفضل نماذج تمام (Tamam Forms) وكائنات تمام (Tamam Objects).'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('كائنات تمام (Tamam Objects)')).toBeInTheDocument();
    expect(screen.getByText('نماذج تمام (Tamam Forms)')).toBeInTheDocument();
    expect(screen.getByText('أنظمة ERP مصغرة حسب الطلب للأقسام')).toBeInTheDocument();
  });

  it('renders the Tamam brand signature in the footer with bidirectional isolation across EN, FR, and AR', () => {
    const onNavigate = vi.fn();
    render(<LandingPage onNavigateToWorkspace={onNavigate} />);

    // EN
    const sigEn = screen.getByTestId('landing-brand-signature');
    expect(sigEn).toHaveTextContent(
      'Tamam (تمام) — From the Arabic for seamless fulfilment: the quiet certainty that every workflow runs its full course, with nothing left hanging.'
    );
    const arSpanEn = sigEn.querySelector('span[lang="ar"][dir="rtl"]');
    expect(arSpanEn).toHaveTextContent('تمام');

    // FR
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    const sigFr = screen.getByTestId('landing-brand-signature');
    expect(sigFr).toHaveTextContent(
      'Tamam (تمام) — De l’arabe signifiant l’accomplissement sans reste : la certitude tranquille d’un processus mené à terme, sans rien laisser en suspens.'
    );
    const arSpanFr = sigFr.querySelector('span[lang="ar"][dir="rtl"]');
    expect(arSpanFr).toHaveTextContent('تمام');

    // AR
    fireEvent.click(screen.getByRole('button', { name: 'العربية' }));
    const sigAr = screen.getByTestId('landing-brand-signature');
    expect(sigAr).toHaveTextContent(
      'تمام — من تمام الأمر وإحكامه: اليقين الهادئ بأنّ كل مسارٍ يبلغ غايته دون نقصان أو تعليق.'
    );
  });
});
