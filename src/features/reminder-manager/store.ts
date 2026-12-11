import { useState, useEffect, useCallback } from "react";
import { getRaw, setRaw } from "../../core/rawStorage";
import { filterExactSeedRecords, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS } from "../../core/legacySeed";
import { LEGACY_REMINDER_SEED_FINGERPRINTS } from "./legacySeedFingerprints";
import {
  ReminderRule,
  ReminderInstance,
  SnoozeRecord,
  NotificationLog,
  ReminderSourceApp,
  TriggerType,
} from "./types";

const REMINDER_STORAGE_KEY = "aio_reminder_manager_data_v1";

interface ReminderState {
  rules: ReminderRule[];
  instances: ReminderInstance[];
  snoozes: SnoozeRecord[];
  logs: NotificationLog[];
}

const DEFAULT_RULES: ReminderRule[] = [];

const DEFAULT_INSTANCES: ReminderInstance[] = [];

const DEFAULT_LOGS: NotificationLog[] = [];

export function useReminderManager() {
  const [state, setState] = useState<ReminderState>(() => {
    try {
      const saved = getRaw(REMINDER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<ReminderState>;
        return {
          rules: filterExactSeedRecords(Array.isArray(parsed.rules) ? parsed.rules : [], LEGACY_REMINDER_SEED_FINGERPRINTS.rules, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
          instances: filterExactSeedRecords(Array.isArray(parsed.instances) ? parsed.instances : [], LEGACY_REMINDER_SEED_FINGERPRINTS.instances, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
          snoozes: Array.isArray(parsed.snoozes) ? parsed.snoozes : [],
          logs: filterExactSeedRecords(Array.isArray(parsed.logs) ? parsed.logs : [], LEGACY_REMINDER_SEED_FINGERPRINTS.logs, DYNAMIC_RUNTIME_TIMESTAMP_FIELDS),
        };
      }
    } catch (e) {
      console.error("Failed to load reminder state", e);
    }
    return {
      rules: DEFAULT_RULES,
      instances: DEFAULT_INSTANCES,
      snoozes: [],
      logs: DEFAULT_LOGS,
    };
  });

  useEffect(() => {
    try {
      setRaw(REMINDER_STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Failed to persist reminder state", e);
    }
  }, [state]);

  const notifyChange = useCallback(() => {
    window.dispatchEvent(new Event("aio_data_updated"));
  }, []);

  // DISMISS INSTANCE (§13)
  const dismissInstance = useCallback((instanceId: string) => {
    setState((prev) => {
      const now = new Date().toISOString();
      const updatedInstances = prev.instances.map((i) =>
        i.id === instanceId ? { ...i, status: "dismissed" as const, dismissedAt: now } : i
      );
      const newLog: NotificationLog = {
        id: "log-" + Date.now().toString(36),
        instanceId,
        event: "dismissed",
        timestamp: now,
      };
      return {
        ...prev,
        instances: updatedInstances,
        logs: [newLog, ...prev.logs],
      };
    });
    notifyChange();
  }, [notifyChange]);

  // SNOOZE INSTANCE (§7)
  const snoozeInstance = useCallback((instanceId: string, durationMinutes: number) => {
    setState((prev) => {
      const original = prev.instances.find((i) => i.id === instanceId);
      if (!original) return prev;

      const now = new Date();
      const snoozeUntil = new Date(now.getTime() + durationMinutes * 60000).toISOString();

      const snoozeRec: SnoozeRecord = {
        id: "snz-" + Date.now().toString(36),
        instanceId,
        snoozedAt: now.toISOString(),
        snoozeUntil,
        snoozeDurationMinutes: durationMinutes,
      };

      // Create new instance for snoozeUntil (§7: "Snooze membuat ReminderInstance baru")
      const newInstance: ReminderInstance = {
        id: "inst-" + Date.now().toString(36),
        ruleId: original.ruleId,
        title: original.title,
        sourceApp: original.sourceApp,
        scheduledAt: snoozeUntil,
        status: "pending",
      };

      const newLog: NotificationLog = {
        id: "log-" + Date.now().toString(36),
        instanceId,
        event: "snoozed",
        timestamp: now.toISOString(),
        metadata: { snoozeDurationMinutes: durationMinutes },
      };

      return {
        ...prev,
        instances: [
          ...prev.instances.map((i) =>
            i.id === instanceId ? { ...i, status: "snoozed" as const, snoozeUntil } : i
          ),
          newInstance,
        ],
        snoozes: [snoozeRec, ...prev.snoozes],
        logs: [newLog, ...prev.logs],
      };
    });
    notifyChange();
  }, [notifyChange]);

  // TRIGGER MANUALLY (§3.2 - Uji coba pengiriman)
  const triggerManually = useCallback((ruleId: string) => {
    setState((prev) => {
      const rule = prev.rules.find((r) => r.id === ruleId);
      if (!rule) return prev;

      const now = new Date().toISOString();
      const newInstance: ReminderInstance = {
        id: "inst-manual-" + Date.now().toString(36),
        ruleId: rule.id,
        title: rule.message || "Manual Trigger Test",
        sourceApp: rule.sourceApp,
        scheduledAt: now,
        status: "delivered",
        sentAt: now,
      };

      const newLog: NotificationLog = {
        id: "log-" + Date.now().toString(36),
        instanceId: newInstance.id,
        event: "delivered",
        timestamp: now,
        metadata: { triggeredManually: true, channels: rule.channels },
      };

      return {
        ...prev,
        instances: [newInstance, ...prev.instances],
        logs: [newLog, ...prev.logs],
      };
    });
    notifyChange();
  }, [notifyChange]);

  // TOGGLE PAUSE RULE (§3.2)
  const togglePauseRule = useCallback((ruleId: string) => {
    setState((prev) => ({
      ...prev,
      rules: prev.rules.map((r) =>
        r.id === ruleId
          ? { ...r, status: r.status === "active" ? ("paused" as const) : ("active" as const) }
          : r
      ),
    }));
    notifyChange();
  }, [notifyChange]);

  // CREATE NEW RULE (§3.2)
  const createRule = useCallback(
    (data: {
      sourceApp: ReminderSourceApp;
      sourceId?: string;
      triggerType: TriggerType;
      triggerConfig: ReminderRule["triggerConfig"];
      channels: ReminderRule["channels"];
      message: string;
    }) => {
      const ruleId = "rule-" + Date.now().toString(36);
      const newRule: ReminderRule = {
        id: ruleId,
        sourceApp: data.sourceApp,
        sourceId: data.sourceId || "manual-" + Date.now().toString(36),
        triggerType: data.triggerType,
        triggerConfig: data.triggerConfig,
        channels: data.channels.length > 0 ? data.channels : ["in_app"],
        status: "active",
        message: data.message.trim(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const scheduledAt =
        data.triggerConfig.triggerAt || new Date(Date.now() + 30 * 60000).toISOString();

      const newInstance: ReminderInstance = {
        id: "inst-" + Date.now().toString(36),
        ruleId,
        title: data.message,
        sourceApp: data.sourceApp,
        scheduledAt,
        status: "pending",
      };

      setState((prev) => ({
        ...prev,
        rules: [newRule, ...prev.rules],
        instances: [newInstance, ...prev.instances],
      }));

      notifyChange();
      return newRule;
    },
    [notifyChange]
  );

  return {
    state,
    dismissInstance,
    snoozeInstance,
    triggerManually,
    togglePauseRule,
    createRule,
  };
}
