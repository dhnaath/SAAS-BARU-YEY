import { create } from "zustand";
import { persist } from "zustand/middleware";
import { createWorkspaceStorage } from "../../core/persistStorage";
import { filterExactSeedRecords, filterExactSeedRecordsByKey, getRecordFingerprint } from "../../core/legacySeed";
import { LEGACY_STATISTICS_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  Metric,
  Dashboard,
  Widget,
  AlertRule,
  CorrelationAnalysis,
  MetricTimeSeriesPoint,
} from "./types";

interface StatisticsStore {
  metrics: Metric[];
  dashboards: Dashboard[];
  selectedDashboardId: string | null;
  alertRules: AlertRule[];
  correlations: CorrelationAnalysis[];
  timeSeriesData: Record<string, MetricTimeSeriesPoint[]>;

  setSelectedDashboardId: (id: string | null) => void;

  // Dashboards
  createDashboard: (title: string, description?: string) => string;
  addWidgetToDashboard: (dashboardId: string, widget: Omit<Widget, "id" | "dashboardId">) => void;
  removeWidget: (dashboardId: string, widgetId: string) => void;

  // Metrics
  updateMetricValue: (metricId: string, newValue: number) => void;

  // Alerts
  createAlertRule: (rule: Omit<AlertRule, "id" | "isActive">) => void;
  toggleAlertRule: (ruleId: string) => void;
  deleteAlertRule: (ruleId: string) => void;
}

const INITIAL_METRICS: Metric[] = [];

const INITIAL_TIME_SERIES: Record<string, MetricTimeSeriesPoint[]> = {};

const INITIAL_DASHBOARDS: Dashboard[] = [];

const INITIAL_ALERTS: AlertRule[] = [];

const INITIAL_CORRELATIONS: CorrelationAnalysis[] = [];

export const useStatisticsStore = create<StatisticsStore>()(
  persist(
    (set) => ({
      metrics: INITIAL_METRICS,
      dashboards: INITIAL_DASHBOARDS,
      selectedDashboardId: null,
      alertRules: INITIAL_ALERTS,
      correlations: INITIAL_CORRELATIONS,
      timeSeriesData: INITIAL_TIME_SERIES,

      setSelectedDashboardId: (id) => set({ selectedDashboardId: id }),

      createDashboard: (title, description) => {
        const id = `dash-${Date.now()}`;
        const newDash: Dashboard = {
          id,
          title,
          description,
          widgets: [],
          isDefault: false,
          createdBy: "Pengguna",
          createdAt: new Date().toISOString().split("T")[0],
        };
        set((state) => ({
          dashboards: [...state.dashboards, newDash],
          selectedDashboardId: id,
        }));
        return id;
      },

      addWidgetToDashboard: (dashboardId, widgetData) => {
        const newWidget: Widget = {
          ...widgetData,
          id: `w-${Date.now()}`,
          dashboardId,
        };
        set((state) => ({
          dashboards: state.dashboards.map((d) =>
            d.id === dashboardId ? { ...d, widgets: [...d.widgets, newWidget] } : d
          ),
        }));
      },

      removeWidget: (dashboardId, widgetId) => {
        set((state) => ({
          dashboards: state.dashboards.map((d) =>
            d.id === dashboardId ? { ...d, widgets: d.widgets.filter((w) => w.id !== widgetId) } : d
          ),
        }));
      },

      updateMetricValue: (metricId, newValue) => {
        set((state) => ({
          metrics: state.metrics.map((m) =>
            m.id === metricId
              ? { ...m, previousValue: m.currentValue, currentValue: newValue }
              : m
          ),
        }));
      },

      createAlertRule: (ruleData) => {
        const newRule: AlertRule = {
          ...ruleData,
          id: `alt-${Date.now()}`,
          isActive: true,
        };
        set((state) => ({ alertRules: [...state.alertRules, newRule] }));
      },

      toggleAlertRule: (ruleId) => {
        set((state) => ({
          alertRules: state.alertRules.map((a) =>
            a.id === ruleId ? { ...a, isActive: !a.isActive } : a
          ),
        }));
      },

      deleteAlertRule: (ruleId) => {
        set((state) => ({
          alertRules: state.alertRules.filter((a) => a.id !== ruleId),
        }));
      },
    }),
    {
      name: "ecosystem-statistics-storage",
      storage: createWorkspaceStorage(),
      version: 1,
      migrate: (persistedState: unknown) => {
        const state = (persistedState || {}) as Partial<StatisticsStore>;
        const nextDashboards = filterExactSeedRecords(Array.isArray(state.dashboards) ? state.dashboards : [], LEGACY_STATISTICS_SEED_FINGERPRINTS.dashboards);
        const hasSelected = nextDashboards.some((d) => d.id === state.selectedDashboardId);
        const rawSeries = (state.timeSeriesData && typeof state.timeSeriesData === "object") ? state.timeSeriesData : {};
        const nextSeries: Record<string, MetricTimeSeriesPoint[]> = {};
        for (const [k, v] of Object.entries(rawSeries)) {
          const expected = LEGACY_STATISTICS_SEED_FINGERPRINTS.timeSeriesData?.[k];
          if (!expected || getRecordFingerprint(v) !== expected) {
            nextSeries[k] = v;
          }
        }
        return {
          ...state,
          metrics: filterExactSeedRecords(Array.isArray(state.metrics) ? state.metrics : [], LEGACY_STATISTICS_SEED_FINGERPRINTS.metrics),
          dashboards: nextDashboards,
          selectedDashboardId: hasSelected ? (state.selectedDashboardId ?? null) : null,
          alertRules: filterExactSeedRecords(Array.isArray(state.alertRules) ? state.alertRules : [], LEGACY_STATISTICS_SEED_FINGERPRINTS.alertRules),
          correlations: filterExactSeedRecordsByKey(Array.isArray(state.correlations) ? state.correlations : [], (c) => `${c.metricA}|${c.metricB}`, LEGACY_STATISTICS_SEED_FINGERPRINTS.correlations),
          timeSeriesData: nextSeries,
        } as StatisticsStore;
      },
    }
  )
);
