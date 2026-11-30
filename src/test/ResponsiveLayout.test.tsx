import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, within, act } from '@testing-library/react';
import { AppLayout } from '../components/layout/AppLayout';
import { TaskCenterView } from '../components/views/TaskCenterView';
import { ServicePortalView } from '../components/views/ServicePortalView';
import { useWorkflowStore } from '../hooks/useWorkflowStore';
import { useSmartFormStore } from '../store/useSmartFormStore';
import { repositoryManager } from '../services/repositoryManager';

function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width
  });
  window.dispatchEvent(new Event('resize'));
}

describe('Responsive Layout (Mobile & Tablet — Step F.6)', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    repositoryManager.setMode('demo');
    localStorage.clear();
    setViewportWidth(390);
    act(() => {
      useWorkflowStore.getState().setCurrentTab('dashboard');
    });
  });

  afterEach(() => {
    setViewportWidth(originalInnerWidth);
  });

  it('renders mobile menu trigger in AppLayout and opens/closes the RTL navigation drawer at innerWidth=390', () => {
    const { container } = render(
      <AppLayout>
        <div>Mobile Workspace Content</div>
      </AppLayout>
    );

    // Root container prevents horizontal overflow and preserves dir attribute
    const rootDiv = container.firstChild as HTMLElement;
    expect(rootDiv).toHaveClass('overflow-x-hidden');
    expect(rootDiv).toHaveAttribute('dir');

    // Hamburger button present and drawer initially closed
    const menuTrigger = screen.getByTestId('mobile-menu-trigger');
    expect(menuTrigger).toBeInTheDocument();
    expect(menuTrigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('mobile-nav-drawer')).not.toBeInTheDocument();

    // Open mobile drawer
    fireEvent.click(menuTrigger);
    const drawer = screen.getByTestId('mobile-nav-drawer');
    expect(drawer).toBeInTheDocument();
    expect(drawer).toHaveClass('start-0');
    expect(menuTrigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('mobile-nav-overlay')).toBeInTheDocument();

    // Navigating via a drawer item closes the drawer automatically
    const tasksBtn = within(drawer).getByRole('button', { name: /Task Center|Centre de Tâches|المهام/i });
    fireEvent.click(tasksBtn);
    expect(useWorkflowStore.getState().currentTab).toBe('tasks');
    expect(screen.queryByTestId('mobile-nav-drawer')).not.toBeInTheDocument();

    // Re-open and close using the explicit close button
    fireEvent.click(menuTrigger);
    expect(screen.getByTestId('mobile-nav-drawer')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('mobile-drawer-close'));
    expect(screen.queryByTestId('mobile-nav-drawer')).not.toBeInTheDocument();
  });

  it('renders TaskCenterView responsively on mobile with stacked cards and fullscreen detail panel', () => {
    render(<TaskCenterView />);

    const mobileCards = screen.getByTestId('task-mobile-cards');
    expect(mobileCards).toBeInTheDocument();

    const reviewButtons = within(mobileCards).getAllByRole('button', { name: /Review & Decide/i });
    expect(reviewButtons.length).toBeGreaterThan(0);

    // Clicking a mobile card action opens the fullscreen/480px detail panel
    fireEvent.click(reviewButtons[0]);
    const detailPanel = screen.getByTestId('task-detail-panel');
    expect(detailPanel).toHaveClass('w-full');
    expect(detailPanel).toHaveClass('sm:w-[480px]');

    // Closing the mobile detail panel works cleanly
    fireEvent.click(screen.getByRole('button', { name: /Close task detail panel/i }));
    expect(detailPanel).toHaveClass('hidden');
  });

  it('renders ServicePortalView responsively on mobile and opens the form modal without errors', () => {
    useSmartFormStore.setState({ mySubmissions: [] });

    render(<ServicePortalView />);

    expect(screen.getByText('Service Portal')).toBeInTheDocument();
    const startButtons = screen.getAllByRole('button', { name: /Start Request/i });
    expect(startButtons.length).toBeGreaterThan(0);

    // Open form modal and verify action buttons render cleanly
    fireEvent.click(startButtons[0]);
    expect(screen.getByRole('button', { name: /Save Draft/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit Request/i })).toBeInTheDocument();

    // Close form modal
    fireEvent.click(screen.getByRole('button', { name: /Close request form/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
