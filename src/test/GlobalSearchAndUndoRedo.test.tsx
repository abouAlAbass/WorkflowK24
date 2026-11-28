import { describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { AppLayout } from '../components/layout/AppLayout';
import { WorkflowCanvas } from '../components/canvas/WorkflowCanvas';
import { useWorkflowStore } from '../hooks/useWorkflowStore';
import { MAX_UNDO_HISTORY } from '../store/workflow/graphSlice';

describe('Global Search (Ctrl+K) & Designer Undo/Redo', () => {
  beforeEach(() => {
    act(() => {
      useWorkflowStore.getState().loadTemplate('onboarding');
      useWorkflowStore.getState().setCurrentTab('dashboard');
      useWorkflowStore.getState().clearHistory();
    });
  });

  it('opens GlobalSearchModal on Ctrl+K, filters in real time, navigates with keyboard, and switches tab on Enter', () => {
    render(
      <AppLayout>
        <div>Workspace Content</div>
      </AppLayout>
    );

    expect(screen.queryByTestId('global-search-modal')).not.toBeInTheDocument();

    // Open with Ctrl+K
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByTestId('global-search-modal')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search workflows, SmartForms/i);
    expect(searchInput).toBeInTheDocument();

    // Filter for a pending task ("MacBook")
    fireEvent.change(searchInput, { target: { value: 'MacBook' } });
    const options = screen.getAllByRole('option');
    expect(options.length).toBe(1);
    expect(options[0]).toHaveTextContent(/MacBook Pro M3 Max/i);

    // Press Enter to navigate directly to Tasks view and close modal
    fireEvent.keyDown(searchInput, { key: 'Enter' });
    expect(screen.queryByTestId('global-search-modal')).not.toBeInTheDocument();
    expect(useWorkflowStore.getState().currentTab).toBe('tasks');
  });

  it('opens GlobalSearchModal on header search bar click, supports ArrowDown/ArrowUp and closes on Escape', () => {
    render(
      <AppLayout>
        <div>Workspace Content</div>
      </AppLayout>
    );

    fireEvent.click(screen.getByTestId('global-search-trigger'));
    expect(screen.getByTestId('global-search-modal')).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Search workflows, SmartForms/i);
    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(2);
    expect(options[0]).toHaveAttribute('aria-selected', 'true');

    // Navigate down then up
    fireEvent.keyDown(searchInput, { key: 'ArrowDown' });
    expect(screen.getAllByRole('option')[1]).toHaveAttribute('aria-selected', 'true');

    fireEvent.keyDown(searchInput, { key: 'ArrowUp' });
    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true');

    // Close on Escape
    fireEvent.keyDown(searchInput, { key: 'Escape' });
    expect(screen.queryByTestId('global-search-modal')).not.toBeInTheDocument();
  });

  it('undoes and redoes adding a node via Ctrl+Z / Ctrl+Y and canvas toolbar buttons', () => {
    render(<WorkflowCanvas />);

    const undoBtn = screen.getByTestId('canvas-undo-btn');
    const redoBtn = screen.getByTestId('canvas-redo-btn');

    // Initially empty stacks -> buttons disabled
    expect(undoBtn).toBeDisabled();
    expect(redoBtn).toBeDisabled();

    const initialCount = useWorkflowStore.getState().nodes.length;

    // Add a Timer node
    act(() => {
      useWorkflowStore.getState().addNode('timer', { x: 320, y: 240 });
    });

    expect(useWorkflowStore.getState().nodes.length).toBe(initialCount + 1);
    expect(undoBtn).not.toBeDisabled();
    expect(redoBtn).toBeDisabled();

    // Undo via Ctrl+Z
    fireEvent.keyDown(window, { key: 'z', ctrlKey: true });
    expect(useWorkflowStore.getState().nodes.length).toBe(initialCount);
    expect(undoBtn).toBeDisabled();
    expect(redoBtn).not.toBeDisabled();

    // Redo via Ctrl+Y
    fireEvent.keyDown(window, { key: 'y', ctrlKey: true });
    expect(useWorkflowStore.getState().nodes.length).toBe(initialCount + 1);
    expect(undoBtn).not.toBeDisabled();
    expect(redoBtn).toBeDisabled();

    // Undo via toolbar button click
    fireEvent.click(undoBtn);
    expect(useWorkflowStore.getState().nodes.length).toBe(initialCount);

    // Redo via toolbar button click
    fireEvent.click(redoBtn);
    expect(useWorkflowStore.getState().nodes.length).toBe(initialCount + 1);
  });

  it('caps the Undo history stack at 30 states', () => {
    act(() => {
      for (let i = 0; i < MAX_UNDO_HISTORY + 5; i++) {
        useWorkflowStore.getState().addNode('setVariable', { x: 100 + i * 10, y: 100 });
      }
    });

    expect(useWorkflowStore.getState().historyPast.length).toBe(MAX_UNDO_HISTORY);
  });
});
