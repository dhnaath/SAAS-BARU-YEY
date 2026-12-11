import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_PEOPLE_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Person,
  Organization,
  ContactMethod,
  Relationship,
  PersonTag,
} from "./types";

interface PeopleStore {
  people: Person[];
  organizations: Organization[];
  contactMethods: ContactMethod[];
  relationships: Relationship[];
  tags: PersonTag[];
  selectedPersonId: string | null;

  // Actions
  createPerson: (
    person: Omit<Person, "id" | "createdAt" | "updatedAt" | "status">,
    initialContact?: { type: ContactMethod["type"]; value: string; label: string }
  ) => string;
  updatePerson: (id: string, updates: Partial<Person>) => void;
  deletePerson: (id: string) => void;
  archivePerson: (id: string) => void;
  mergePersons: (targetId: string, sourceId: string) => void;

  addContactMethod: (method: Omit<ContactMethod, "id">) => void;
  removeContactMethod: (id: string) => void;
  setPrimaryContactMethod: (personId: string, methodId: string) => void;

  addRelationship: (rel: Omit<Relationship, "id">) => void;
  removeRelationship: (id: string) => void;

  createOrganization: (org: Omit<Organization, "id">) => string;
  updateOrganization: (id: string, updates: Partial<Organization>) => void;

  createTag: (name: string, color: string) => void;
  setSelectedPersonId: (id: string | null) => void;
}

const INITIAL_ORGS: Organization[] = [];

const INITIAL_TAGS: PersonTag[] = [
  { id: "tag-1", name: "Internal", color: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40" },
  { id: "tag-2", name: "Klien", color: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40" },
  { id: "tag-3", name: "Vendor", color: "bg-amber-500/20 text-amber-300 border-amber-500/40" },
  { id: "tag-4", name: "VIP", color: "bg-purple-500/20 text-purple-300 border-purple-500/40" },
  { id: "tag-5", name: "Stakeholder", color: "bg-rose-500/20 text-rose-300 border-rose-500/40" },
];

const INITIAL_PEOPLE: Person[] = [];

const INITIAL_CONTACT_METHODS: ContactMethod[] = [];

const INITIAL_RELATIONSHIPS: Relationship[] = [];

export const usePeopleStore = create<PeopleStore>()(
  persist(
    (set, get) => ({
      people: INITIAL_PEOPLE,
      organizations: INITIAL_ORGS,
      contactMethods: INITIAL_CONTACT_METHODS,
      relationships: INITIAL_RELATIONSHIPS,
      tags: INITIAL_TAGS,
      selectedPersonId: null,

      createPerson: (data, initialContact) => {
        const id = `per-${Date.now()}`;
        const now = new Date().toISOString();
        const newPerson: Person = {
          ...data,
          id,
          status: "active",
          createdAt: now,
          updatedAt: now,
        };

        const newMethods: ContactMethod[] = [...get().contactMethods];
        if (initialContact && initialContact.value.trim()) {
          newMethods.push({
            id: `cm-${Date.now()}`,
            personId: id,
            type: initialContact.type,
            value: initialContact.value.trim(),
            label: initialContact.label || "Utama",
            isPrimary: true,
          });
        }

        set((state) => ({
          people: [newPerson, ...state.people],
          contactMethods: newMethods,
        }));

        return id;
      },

      updatePerson: (id, updates) => {
        set((state) => ({
          people: state.people.map((p) =>
            p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
          ),
        }));
      },

      deletePerson: (id) => {
        set((state) => ({
          people: state.people.filter((p) => p.id !== id),
          contactMethods: state.contactMethods.filter((c) => c.personId !== id),
          relationships: state.relationships.filter(
            (r) => r.fromPersonId !== id && r.toPersonId !== id
          ),
          selectedPersonId: state.selectedPersonId === id ? null : state.selectedPersonId,
        }));
      },

      archivePerson: (id) => {
        set((state) => ({
          people: state.people.map((p) =>
            p.id === id ? { ...p, status: "archived", updatedAt: new Date().toISOString() } : p
          ),
        }));
      },

      mergePersons: (targetId, sourceId) => {
        const { people, contactMethods, relationships } = get();
        const target = people.find((p) => p.id === targetId);
        const source = people.find((p) => p.id === sourceId);
        if (!target || !source) return;

        // Move contact methods from source to target
        const updatedContacts = contactMethods.map((cm) =>
          cm.personId === sourceId ? { ...cm, personId: targetId } : cm
        );

        // Move relationships
        const updatedRels = relationships.map((r) => {
          let updated = { ...r };
          if (updated.fromPersonId === sourceId) updated.fromPersonId = targetId;
          if (updated.toPersonId === sourceId) updated.toPersonId = targetId;
          return updated;
        });

        // Merge tags
        const combinedTags = Array.from(new Set([...target.tags, ...source.tags]));

        set((state) => ({
          people: state.people
            .filter((p) => p.id !== sourceId)
            .map((p) =>
              p.id === targetId
                ? {
                    ...p,
                    tags: combinedTags,
                    notes: `${p.notes || ""}\n[Merged with ${source.fullName}]: ${source.notes || ""}`.trim(),
                    updatedAt: new Date().toISOString(),
                  }
                : p
            ),
          contactMethods: updatedContacts,
          relationships: updatedRels,
          selectedPersonId: targetId,
        }));
      },

      addContactMethod: (data) => {
        const newCm: ContactMethod = {
          ...data,
          id: `cm-${Date.now()}`,
        };
        set((state) => ({ contactMethods: [...state.contactMethods, newCm] }));
      },

      removeContactMethod: (id) => {
        set((state) => ({
          contactMethods: state.contactMethods.filter((c) => c.id !== id),
        }));
      },

      setPrimaryContactMethod: (personId, methodId) => {
        set((state) => ({
          contactMethods: state.contactMethods.map((c) =>
            c.personId === personId ? { ...c, isPrimary: c.id === methodId } : c
          ),
        }));
      },

      addRelationship: (data) => {
        const newRel: Relationship = {
          ...data,
          id: `rel-${Date.now()}`,
        };
        set((state) => ({ relationships: [...state.relationships, newRel] }));
      },

      removeRelationship: (id) => {
        set((state) => ({
          relationships: state.relationships.filter((r) => r.id !== id),
        }));
      },

      createOrganization: (data) => {
        const id = `org-${Date.now()}`;
        const newOrg: Organization = {
          ...data,
          id,
        };
        set((state) => ({ organizations: [...state.organizations, newOrg] }));
        return id;
      },

      updateOrganization: (id, updates) => {
        set((state) => ({
          organizations: state.organizations.map((o) =>
            o.id === id ? { ...o, ...updates } : o
          ),
        }));
      },

      createTag: (name, color) => {
        const newTag: PersonTag = {
          id: `tag-${Date.now()}`,
          name,
          color,
        };
        set((state) => ({ tags: [...state.tags, newTag] }));
      },

      setSelectedPersonId: (id) => set({ selectedPersonId: id }),
    }),
    {
      name: "ecosystem-people-manager-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<PeopleStore>;
        return {
          ...state,
          organizations: filterExactSeedRecords(Array.isArray(state.organizations) ? state.organizations : [], LEGACY_PEOPLE_SEED_FINGERPRINTS.organizations),
          people: filterExactSeedRecords(Array.isArray(state.people) ? state.people : [], LEGACY_PEOPLE_SEED_FINGERPRINTS.people),
          contactMethods: filterExactSeedRecords(Array.isArray(state.contactMethods) ? state.contactMethods : [], LEGACY_PEOPLE_SEED_FINGERPRINTS.contactMethods),
          relationships: filterExactSeedRecords(Array.isArray(state.relationships) ? state.relationships : [], LEGACY_PEOPLE_SEED_FINGERPRINTS.relationships),
        } as PeopleStore;
      },
    }
  )
);
