import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WorkflowStudioListView } from '../components/views/WorkflowStudioListView';
import { HeaderToolbar } from '../components/header/HeaderToolbar';
import { useWorkflowStore } from '../store/useWorkflowStore';

describe('Workflow Studio list landing, More Actions portal, and version publishing', () => {
  beforeEach(() => {
    localStorage.clear();
    useWorkflowStore.setState({
      studioMode: 'list',
      activeWorkflowKey: null,
      activeWorkflowVersion: 1,
      activeWorkflowCategory: 'Operations',
      savedWorkflows: [
        {
          id: 'wf-ptw-legacy',
          name: 'Permis de Travail CSE',
          savedAt: '2026-12-22T10:00:00Z',
          activeVersionNumber: 1,
          versionsCount: 1,
          category: 'HSE',
          description: 'Validation sécurité industrielle',
          schema: {
            id: 'wf-ptw-legacy',
            name: 'Permis de Travail CSE',
            version: '1.0.0',
            description: 'Validation sécurité industrielle',
            createdAt: '2026-12-22T10:00:00Z',
            updatedAt: '2026-12-22T10:00:00Z',
            nodes: [
              { id: 'n1', type: 'trigger', position: { x: 0, y: 0 }, data: { nodeType: 'trigger', label: 'Start' } }
            ],
            edges: []
          }
        }
      ]
    });
  });

  it('opens Workflow Studio on the workflow list first and allows editing an existing workflow', () => {
    expect(useWorkflowStore.getState().studioMode).toBe('list');

    render(<WorkflowStudioListView />);

    expect(screen.getByText('Workflow Studio')).toBeInTheDocument();
    expect(screen.getByText('Permis de Travail CSE')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Éditer \/ Nouvelle v2/i }));

    const state = useWorkflowStore.getState();
    expect(state.studioMode).toBe('editor');
    expect(state.activeWorkflowKey).toBe('wf-ptw-legacy');
    expect(state.activeWorkflowVersion).toBe(1);
  });

  it('renders More Actions overflow menu in a document.body portal with z-[9999] so it never appears behind the canvas', async () => {
    useWorkflowStore.getState().editWorkflow('wf-ptw-legacy');

    const { container } = render(
      <HeaderToolbar
        onOpenJsonModal={vi.fn()}
        onOpenValidationModal={vi.fn()}
        onOpenPackageModal={vi.fn()}
      />
    );

    const moreBtn = screen.getByRole('button', { name: /more|plus/i });
    fireEvent.click(moreBtn);

    const menu = await screen.findByTestId('toolbar-overflow-menu');
    expect(menu).toBeInTheDocument();
    expect(menu.className).toContain('fixed');
    expect(menu.className).toContain('z-[9999]');
    // Rendered in document.body portal, NOT inside <header>
    expect(container.querySelector('header')?.contains(menu)).toBe(false);
    expect(document.body.contains(menu)).toBe(true);
  });

  it('publishes a new version on the same workflowKey while preserving legacy v1 schema in versions history', async () => {
    useWorkflowStore.getState().editWorkflow('wf-ptw-legacy');
    useWorkflowStore.getState().setWorkflowName('Permis de Travail CSE v2');

    const published = await useWorkflowStore.getState().publishNewVersion('Ajout étape exploitation');

    expect(published.id).toBe('wf-ptw-legacy');
    expect(published.activeVersionNumber).toBe(2);
    expect(published.versions).toHaveLength(2);
    expect(published.versions![0].versionNumber).toBe(2);
    expect(published.versions![0].isActive).toBe(true);
    expect(published.versions![1].versionNumber).toBe(1);
    expect(published.versions![1].isActive).toBe(false);
    expect(published.versions![1].graphJson).toContain('Permis de Travail CSE');

    // Returning to list works cleanly
    useWorkflowStore.getState().openWorkflowList();
    expect(useWorkflowStore.getState().studioMode).toBe('list');
  });
});
