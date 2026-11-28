import { describe, it, expect, afterEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import {
  ALL_ROLES,
  ASSIGNABLE_ROLES,
  PERMISSIONS,
  ROLES,
  canAccessRoute,
  hasPermission,
  isAdminRole
} from '../types/roles';
import { AppLayout } from '../components/layout/AppLayout';
import { repositoryManager } from '../services/repositoryManager';
import { useWorkflowStore } from '../hooks/useWorkflowStore';

describe('Designer Role RBAC & System Admin Route Guards', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    repositoryManager.setMode('demo');
    useWorkflowStore.setState({ appMode: 'demo' });
  });

  it('grants workflows.write and designs.write to Designer while denying users.manage, users.read, and AdminOnly', () => {
    expect(ROLES.Designer).toBe('Designer');
    expect(ALL_ROLES).toContain(ROLES.Designer);
    expect(ASSIGNABLE_ROLES).toContain(ROLES.Designer);

    // Editing permissions granted to Designer
    expect(hasPermission(ROLES.Designer, PERMISSIONS.WorkflowsWrite)).toBe(true);
    expect(hasPermission(ROLES.Designer, PERMISSIONS.DesignsWrite)).toBe(true);

    // Admin permissions denied to Designer
    expect(hasPermission(ROLES.Designer, PERMISSIONS.UsersManage)).toBe(false);
    expect(hasPermission(ROLES.Designer, PERMISSIONS.UsersRead)).toBe(false);
    expect(isAdminRole(ROLES.Designer)).toBe(false);

    // AdminOnly roles stay aligned with backend Program.cs
    expect(isAdminRole(ROLES.Administrator)).toBe(true);
    expect(isAdminRole(ROLES.BpmAdministrator)).toBe(true);
  });

  it('blocks Designer on system administration routes while allowing design routes', () => {
    expect(canAccessRoute(ROLES.Designer, 'designer')).toBe(true);
    expect(canAccessRoute(ROLES.Designer, 'smartforms')).toBe(true);
    expect(canAccessRoute(ROLES.Designer, 'smartobjects')).toBe(true);
    expect(canAccessRoute(ROLES.Designer, 'dashboard')).toBe(true);

    // System admin routes blocked for Designer
    expect(canAccessRoute(ROLES.Designer, 'users')).toBe(false);
    expect(canAccessRoute(ROLES.Designer, 'settings')).toBe(false);

    // Allowed for AdminOnly roles
    expect(canAccessRoute(ROLES.Administrator, 'users')).toBe(true);
    expect(canAccessRoute(ROLES.Administrator, 'settings')).toBe(true);
    expect(canAccessRoute(ROLES.BpmAdministrator, 'users')).toBe(true);
    expect(canAccessRoute(ROLES.BpmAdministrator, 'settings')).toBe(true);
  });

  it('hides Users and Settings navigation links in AppLayout for a connected Designer user', () => {
    repositoryManager.setMode('connected');
    useWorkflowStore.setState({ appMode: 'connected' });

    const repo = repositoryManager.getRepository();
    vi.spyOn(repo, 'getAuthSession').mockReturnValue({
      token: 'fake-jwt-token',
      user: {
        id: 'usr-designer',
        name: 'Studio Designer',
        email: 'designer@tamam.local',
        role: ROLES.Designer,
        group: 'Design',
        status: 'Active',
        avatarUrl: '/avatars/user-3.svg'
      }
    });

    render(
      <AppLayout>
        <div>Designer Workspace</div>
      </AppLayout>
    );

    // Design navigation items remain accessible
    expect(screen.getByRole('button', { name: /Workflow Designer|Studio de Workflow/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Form Designer|SmartForms/i })).toBeInTheDocument();

    // System admin routes are hidden from the sidebar
    expect(screen.queryByRole('button', { name: /^Users & Roles$|^Utilisateurs/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Settings$|^Paramètres/i })).not.toBeInTheDocument();
  });
});
