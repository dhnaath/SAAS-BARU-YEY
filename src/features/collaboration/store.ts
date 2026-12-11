/**
 * CATATAN ARSITEKTUR IZIN:
 * Role dan permission di dalam store ini (`roles`, `roleId`, `permissions`) saat ini HANYA
 * merupakan data tampilan modul Collaboration dan TIDAK dihubungkan ke pemeriksaan izin `can()`.
 * `MATRIX` di `src/core/permissions.ts` tetap menjadi satu-satunya sumber kebenaran otorisasi.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_COLLABORATION_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import { getCurrentSession } from "../../core/session";
import { DEFAULT_WORKSPACE_ID } from "../../core/storage";
import {
  Workspace,
  Member,
  Team,
  Role,
  Permission,
  GenericComment,
  Share,
  ActivityFeedItem,
  MemberStatus,
  CollaborationItem,
  CollaborationStage,
} from "./types";

function currentWorkspaceId(): string {
  return getCurrentSession()?.workspaceId || DEFAULT_WORKSPACE_ID;
}

interface CollaborationStore {
  workspace: Workspace;
  members: Member[];
  teams: Team[];
  roles: Role[];
  comments: GenericComment[];
  shares: Share[];
  activityFeed: ActivityFeedItem[];
  items: CollaborationItem[];

  // Workspace
  updateWorkspace: (updates: Partial<Workspace>) => void;

  // Collaboration Pipeline Items (T04)
  createItem: (
    data: Omit<CollaborationItem, "id" | "createdAt" | "updatedAt">
  ) => CollaborationItem;
  updateItem: (id: string, updates: Partial<CollaborationItem>) => void;
  moveItemStage: (id: string, stage: CollaborationStage) => void;
  deleteItem: (id: string) => void;

  // Members
  inviteMember: (data: Omit<Member, "id" | "workspaceId" | "joinedAt">) => void;
  updateMemberStatus: (memberId: string, status: MemberStatus) => void;
  updateMemberRole: (memberId: string, roleId: string, roleName: string) => void;
  removeMember: (memberId: string) => void;

  // Teams
  createTeam: (data: Omit<Team, "id" | "workspaceId">) => void;
  addMemberToTeam: (teamId: string, memberId: string) => void;
  removeMemberFromTeam: (teamId: string, memberId: string) => void;

  // Roles & Permissions
  createRole: (name: string, permissions: Omit<Permission, "id" | "roleId">[]) => void;
  updateRolePermissions: (roleId: string, permissions: Permission[]) => void;

  // Generic Comments
  addComment: (comment: Omit<GenericComment, "id" | "createdAt">) => void;
  deleteComment: (commentId: string) => void;

  // Sharing
  createShare: (share: Omit<Share, "id" | "sharedAt">) => void;
  revokeShare: (shareId: string) => void;

  // Activity Feed Logging
  logActivity: (item: Omit<ActivityFeedItem, "id" | "workspaceId" | "timestamp">) => void;
}

const INITIAL_ROLES: Role[] = [
  {
    id: "role-admin",
    workspaceId: "ws-main",
    name: "Workspace Administrator",
    isSystemDefault: true,
    permissions: [
      { id: "p-adm-1", roleId: "role-admin", resourceType: "app", resourceRef: "*", actions: ["read", "write", "delete", "share", "approve"] },
    ],
  },
  {
    id: "role-editor",
    workspaceId: "ws-main",
    name: "Standard Editor",
    isSystemDefault: true,
    permissions: [
      { id: "p-ed-1", roleId: "role-editor", resourceType: "app", resourceRef: "task_manager", actions: ["read", "write"] },
      { id: "p-ed-2", roleId: "role-editor", resourceType: "app", resourceRef: "deliverable_manager", actions: ["read", "write"] },
      { id: "p-ed-3", roleId: "role-editor", resourceType: "app", resourceRef: "wiki", actions: ["read", "write"] },
    ],
  },
  {
    id: "role-viewer",
    workspaceId: "ws-main",
    name: "Read-Only Stakeholder",
    isSystemDefault: true,
    permissions: [
      { id: "p-vw-1", roleId: "role-viewer", resourceType: "app", resourceRef: "*", actions: ["read"] },
    ],
  },
  {
    id: "role-finance",
    workspaceId: "ws-main",
    name: "Finance Approver",
    isSystemDefault: false,
    permissions: [
      { id: "p-fn-1", roleId: "role-finance", resourceType: "app", resourceRef: "financial_apps", actions: ["read", "write", "approve"] },
      { id: "p-fn-2", roleId: "role-finance", resourceType: "app", resourceRef: "deliverable_manager", actions: ["read", "approve"] },
    ],
  },
];

const INITIAL_MEMBERS: Member[] = [];

const INITIAL_TEAMS: Team[] = [];

const INITIAL_COMMENTS: GenericComment[] = [];

const INITIAL_SHARES: Share[] = [];

const INITIAL_ACTIVITY: ActivityFeedItem[] = [];

const INITIAL_ITEMS: CollaborationItem[] = [];

export const useCollaborationStore = create<CollaborationStore>()(
  persist(
    (set) => ({
      workspace: {
        id: "ws-main",
        name: "Workspace Utama",
        plan: "enterprise",
        ownerId: "local-owner",
        createdAt: "2026-01-01T00:00:00Z",
      },
      members: INITIAL_MEMBERS,
      teams: INITIAL_TEAMS,
      roles: INITIAL_ROLES,
      comments: INITIAL_COMMENTS,
      shares: INITIAL_SHARES,
      activityFeed: INITIAL_ACTIVITY,
      items: INITIAL_ITEMS,

      updateWorkspace: (updates) => {
        set((state) => ({ workspace: { ...state.workspace, ...updates } }));
      },

      createItem: (data) => {
        const now = new Date().toISOString();
        const created: CollaborationItem = {
          ...data,
          id: `collab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({
          items: [created, ...state.items],
        }));
        return created;
      },

      updateItem: (id, updates) => {
        const now = new Date().toISOString();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, ...updates, updatedAt: now } : item
          ),
        }));
      },

      moveItemStage: (id, stage) => {
        const now = new Date().toISOString();
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id ? { ...item, stage, updatedAt: now } : item
          ),
        }));
      },

      deleteItem: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
          comments: state.comments.filter(
            (c) => !(c.entityType === "collaboration" && c.entityId === id)
          ),
        }));
      },

      inviteMember: (data) => {
        const newMember: Member = {
          ...data,
          id: `m-${Date.now()}`,
          workspaceId: currentWorkspaceId(),
          joinedAt: new Date().toISOString().split("T")[0],
        };
        set((state) => ({ members: [...state.members, newMember] }));
      },

      updateMemberStatus: (memberId, status) => {
        set((state) => ({
          members: state.members.map((m) => (m.id === memberId ? { ...m, status } : m)),
        }));
      },

      updateMemberRole: (memberId, roleId, roleName) => {
        set((state) => ({
          members: state.members.map((m) => (m.id === memberId ? { ...m, roleId, roleName } : m)),
        }));
      },

      removeMember: (memberId) => {
        set((state) => ({
          members: state.members.filter((m) => m.id !== memberId),
        }));
      },

      createTeam: (data) => {
        const newTeam: Team = {
          ...data,
          id: `team-${Date.now()}`,
          workspaceId: currentWorkspaceId(),
        };
        set((state) => ({ teams: [...state.teams, newTeam] }));
      },

      addMemberToTeam: (teamId, memberId) => {
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId && !t.memberIds.includes(memberId)
              ? { ...t, memberIds: [...t.memberIds, memberId] }
              : t
          ),
        }));
      },

      removeMemberFromTeam: (teamId, memberId) => {
        set((state) => ({
          teams: state.teams.map((t) =>
            t.id === teamId ? { ...t, memberIds: t.memberIds.filter((id) => id !== memberId) } : t
          ),
        }));
      },

      createRole: (name, permissionsData) => {
        const roleId = `role-${Date.now()}`;
        const newRole: Role = {
          id: roleId,
          workspaceId: currentWorkspaceId(),
          name,
          isSystemDefault: false,
          permissions: permissionsData.map((p, idx) => ({
            ...p,
            id: `p-${Date.now()}-${idx}`,
            roleId,
          })),
        };
        set((state) => ({ roles: [...state.roles, newRole] }));
      },

      updateRolePermissions: (roleId, permissions) => {
        set((state) => ({
          roles: state.roles.map((r) => (r.id === roleId ? { ...r, permissions } : r)),
        }));
      },

      addComment: (commentData) => {
        const newComment: GenericComment = {
          ...commentData,
          id: `cm-${Date.now()}`,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ comments: [newComment, ...state.comments] }));
      },

      deleteComment: (commentId) => {
        set((state) => ({ comments: state.comments.filter((c) => c.id !== commentId) }));
      },

      createShare: (shareData) => {
        const newShare: Share = {
          ...shareData,
          id: `sh-${Date.now()}`,
          sharedAt: new Date().toISOString(),
        };
        set((state) => ({ shares: [newShare, ...state.shares] }));
      },

      revokeShare: (shareId) => {
        set((state) => ({ shares: state.shares.filter((s) => s.id !== shareId) }));
      },

      logActivity: (item) => {
        const newAct: ActivityFeedItem = {
          ...item,
          id: `act-${Date.now()}`,
          workspaceId: currentWorkspaceId(),
          timestamp: new Date().toISOString(),
        };
        set((state) => ({ activityFeed: [newAct, ...state.activityFeed] }));
      },
    }),
    {
      name: "ecosystem-collaboration-storage",
      storage: createWorkspaceStorage(),
      version: 2,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<CollaborationStore>;
        const ws = state.workspace && state.workspace.name === "PT Nusantara Digital Workspace" && state.workspace.ownerId === "u-andi"
          ? { ...state.workspace, name: "Workspace Utama", ownerId: "local-owner" }
          : state.workspace;
        return {
          ...state,
          workspace: ws,
          members: filterExactSeedRecords(Array.isArray(state.members) ? state.members : [], LEGACY_COLLABORATION_SEED_FINGERPRINTS.members),
          teams: filterExactSeedRecords(Array.isArray(state.teams) ? state.teams : [], LEGACY_COLLABORATION_SEED_FINGERPRINTS.teams),
          comments: filterExactSeedRecords(Array.isArray(state.comments) ? state.comments : [], LEGACY_COLLABORATION_SEED_FINGERPRINTS.comments),
          shares: filterExactSeedRecords(Array.isArray(state.shares) ? state.shares : [], LEGACY_COLLABORATION_SEED_FINGERPRINTS.shares),
          activityFeed: filterExactSeedRecords(Array.isArray(state.activityFeed) ? state.activityFeed : [], LEGACY_COLLABORATION_SEED_FINGERPRINTS.activityFeed),
          items: Array.isArray(state.items) ? state.items : [],
        } as CollaborationStore;
      },
    }
  )
);

