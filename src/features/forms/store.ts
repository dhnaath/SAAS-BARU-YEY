import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords } from "../../core/legacySeed";
import { LEGACY_FORMS_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Form,
  FormField,
  ConditionalRule,
  ActionMapping,
  FormResponse,
} from "./types";

interface FormStore {
  forms: Form[];
  responses: FormResponse[];
  selectedFormId: string | null;

  setSelectedFormId: (id: string | null) => void;
  createForm: (data: Omit<Form, "id" | "createdAt" | "fields" | "conditionalRules" | "actionMappings">) => string;
  updateForm: (id: string, updates: Partial<Form>) => void;
  deleteForm: (id: string) => void;

  // Fields
  addField: (formId: string, field: Omit<FormField, "id" | "formId" | "order">) => void;
  updateField: (formId: string, fieldId: string, updates: Partial<FormField>) => void;
  removeField: (formId: string, fieldId: string) => void;

  // Conditional Rules
  addConditionalRule: (formId: string, rule: Omit<ConditionalRule, "id" | "formId">) => void;
  removeConditionalRule: (formId: string, ruleId: string) => void;

  // Action Mappings
  addActionMapping: (formId: string, mapping: Omit<ActionMapping, "id" | "formId">) => void;
  removeActionMapping: (formId: string, mappingId: string) => void;

  // Responses & Submissions
  submitResponse: (formId: string, answers: { fieldId: string; value: any }[], submittedBy?: string) => string;
  retryActionMapping: (responseId: string) => void;
}

const INITIAL_FORMS: Form[] = [];

const INITIAL_RESPONSES: FormResponse[] = [];

export const useFormStore = create<FormStore>()(
  persist(
    (set, get) => ({
      forms: INITIAL_FORMS,
      responses: INITIAL_RESPONSES,
      selectedFormId: null,

      setSelectedFormId: (id) => set({ selectedFormId: id }),

      createForm: (data) => {
        const id = `form-${Date.now()}`;
        const newForm: Form = {
          ...data,
          id,
          createdAt: new Date().toISOString(),
          fields: [
            {
              id: `f-${Date.now()}-1`,
              formId: id,
              label: "Untitled Question",
              type: "short_text",
              isRequired: false,
              order: 1,
            },
          ],
          conditionalRules: [],
          actionMappings: [],
        };
        set((state) => ({
          forms: [newForm, ...state.forms],
          selectedFormId: id,
        }));
        return id;
      },

      updateForm: (id, updates) => {
        set((state) => ({
          forms: state.forms.map((f) => (f.id === id ? { ...f, ...updates, updatedAt: new Date().toISOString() } : f)),
        }));
      },

      deleteForm: (id) => {
        set((state) => ({
          forms: state.forms.filter((f) => f.id !== id),
          selectedFormId: state.selectedFormId === id ? null : state.selectedFormId,
        }));
      },

      addField: (formId, field) => {
        set((state) => ({
          forms: state.forms.map((f) => {
            if (f.id !== formId) return f;
            const newField: FormField = {
              ...field,
              id: `f-${Date.now()}`,
              formId,
              order: f.fields.length + 1,
            };
            return { ...f, fields: [...f.fields, newField] };
          }),
        }));
      },

      updateField: (formId, fieldId, updates) => {
        set((state) => ({
          forms: state.forms.map((f) => {
            if (f.id !== formId) return f;
            return {
              ...f,
              fields: f.fields.map((fld) => (fld.id === fieldId ? { ...fld, ...updates } : fld)),
            };
          }),
        }));
      },

      removeField: (formId, fieldId) => {
        set((state) => ({
          forms: state.forms.map((f) => {
            if (f.id !== formId) return f;
            return {
              ...f,
              fields: f.fields.filter((fld) => fld.id !== fieldId),
              conditionalRules: f.conditionalRules.filter(
                (r) => r.targetFieldId !== fieldId && r.condition.dependsOnFieldId !== fieldId
              ),
            };
          }),
        }));
      },

      addConditionalRule: (formId, rule) => {
        const newRule: ConditionalRule = {
          ...rule,
          id: `c-${Date.now()}`,
          formId,
        };
        set((state) => ({
          forms: state.forms.map((f) => (f.id === formId ? { ...f, conditionalRules: [...f.conditionalRules, newRule] } : f)),
        }));
      },

      removeConditionalRule: (formId, ruleId) => {
        set((state) => ({
          forms: state.forms.map((f) =>
            f.id === formId ? { ...f, conditionalRules: f.conditionalRules.filter((r) => r.id !== ruleId) } : f
          ),
        }));
      },

      addActionMapping: (formId, mapping) => {
        const newMap: ActionMapping = {
          ...mapping,
          id: `am-${Date.now()}`,
          formId,
        };
        set((state) => ({
          forms: state.forms.map((f) => (f.id === formId ? { ...f, actionMappings: [...f.actionMappings, newMap] } : f)),
        }));
      },

      removeActionMapping: (formId, mappingId) => {
        set((state) => ({
          forms: state.forms.map((f) =>
            f.id === formId ? { ...f, actionMappings: f.actionMappings.filter((m) => m.id !== mappingId) } : f
          ),
        }));
      },

      submitResponse: (formId, answersData, submittedBy) => {
        const id = `resp-${Date.now()}`;
        const newResponse: FormResponse = {
          id,
          formId,
          submittedBy: submittedBy || "Anonymous Guest",
          submittedAt: new Date().toISOString(),
          status: "processed",
          answers: answersData.map((a) => ({
            responseId: id,
            fieldId: a.fieldId,
            value: a.value,
          })),
        };
        set((state) => ({
          responses: [newResponse, ...state.responses],
        }));
        return id;
      },

      retryActionMapping: (responseId) => {
        set((state) => ({
          responses: state.responses.map((r) =>
            r.id === responseId
              ? { ...r, status: "processed", failureReason: undefined }
              : r
          ),
        }));
      },
    }),
    {
      name: "ecosystem-forms-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<FormStore>;
        const nextForms = filterExactSeedRecords(Array.isArray(state.forms) ? state.forms : [], LEGACY_FORMS_SEED_FINGERPRINTS.forms);
        const hasSelected = nextForms.some((f) => f.id === state.selectedFormId);
        return {
          ...state,
          forms: nextForms,
          responses: filterExactSeedRecords(Array.isArray(state.responses) ? state.responses : [], LEGACY_FORMS_SEED_FINGERPRINTS.responses),
          selectedFormId: hasSelected ? (state.selectedFormId ?? null) : null,
        } as FormStore;
      },
    }
  )
);
