import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import * as Notifications from "expo-notifications";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";

import {
  fetchDeviceSnapshot,
  fetchInstalledApps,
  killMany,
  killOne,
  openAppSettings,
  PROTECTED_PACKAGES,
  type DeviceSnapshot,
  type InstalledAppInfo,
} from "./native-bgkiller";

export interface AppSettings {
  autoStart: boolean;
  notifyAfterClean: boolean;
  haptics: boolean;
  excludeSystem: boolean;
}

export interface CleanReport {
  at: number;
  stoppedCount: number;
  skippedCount: number;
  freedRamMb: number;
  savedBatteryPct: number;
  durationMs: number;
}

export type CleanPhase = "idle" | "scanning" | "stopping" | "done";

const DEFAULT_SETTINGS: AppSettings = {
  autoStart: true,
  notifyAfterClean: true,
  haptics: true,
  excludeSystem: true,
};

const KEYS = {
  excluded: "bgkiller.excluded.v1",
  settings: "bgkiller.settings.v1",
  stopped: "bgkiller.stopped.v1",
  lastClean: "bgkiller.lastClean.v1",
};

interface AppStateValue {
  apps: InstalledAppInfo[];
  snapshot: DeviceSnapshot | null;
  loading: boolean;
  refreshing: boolean;
  excluded: Set<string>;
  stoppedPkgs: Set<string>;
  settings: AppSettings;
  lastClean: CleanReport | null;
  cleanPhase: CleanPhase;
  cleanProgress: number; // 0..1
  cleanLog: string[];
  runningApps: InstalledAppInfo[];
  stoppedApps: InstalledAppInfo[];
  totalDrainPct: number;
  totalBgRamMb: number;
  refresh: () => Promise<void>;
  stopAll: () => Promise<void>;
  stopOne: (pkg: string) => Promise<void>;
  wakeOne: (pkg: string) => Promise<void>;
  toggleExcluded: (pkg: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  openSettingsFor: (pkg: string) => Promise<boolean>;
  resetSimulation: () => Promise<void>;
}

const Ctx = createContext<AppStateValue | null>(null);

function vibrate(kind: "light" | "medium" | "success" | "error", enabled: boolean) {
  if (!enabled || Platform.OS === "web") return;
  try {
    if (kind === "light") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    else if (kind === "medium") void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    else if (kind === "success")
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // haptics unavailable (Expo Go / simulator) — ignore
  }
}

async function sendCleanNotification(report: CleanReport) {
  if (Platform.OS === "web") return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (perm.status !== "granted") {
      const req = await Notifications.requestPermissionsAsync();
      if (req.status !== "granted") return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "تم إيقاف تطبيقات الخلفية",
        body: `تم إيقاف ${report.stoppedCount} تطبيق وتحرير ${Math.round(
          report.freedRamMb
        )} MB من الذاكرة. لن تعمل حتى تفتحها بنفسك.`,
      },
      trigger: null,
    });
  } catch {
    // notifications unavailable — ignore
  }
}

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [apps, setApps] = useState<InstalledAppInfo[]>([]);
  const [snapshot, setSnapshot] = useState<DeviceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [stoppedPkgs, setStoppedPkgs] = useState<Set<string>>(new Set());
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [lastClean, setLastClean] = useState<CleanReport | null>(null);
  const [cleanPhase, setCleanPhase] = useState<CleanPhase>("idle");
  const [cleanProgress, setCleanProgress] = useState(0);
  const [cleanLog, setCleanLog] = useState<string[]>([]);
  const cleaningRef = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  // ---- load persisted state + initial data ----
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [ex, se, st, lc] = await Promise.all([
          AsyncStorage.getItem(KEYS.excluded),
          AsyncStorage.getItem(KEYS.settings),
          AsyncStorage.getItem(KEYS.stopped),
          AsyncStorage.getItem(KEYS.lastClean),
        ]);
        if (!alive) return;
        if (ex) setExcluded(new Set(JSON.parse(ex) as string[]));
        if (se) setSettings({ ...DEFAULT_SETTINGS, ...(JSON.parse(se) as Partial<AppSettings>) });
        if (st) setStoppedPkgs(new Set(JSON.parse(st) as string[]));
        if (lc) setLastClean(JSON.parse(lc) as CleanReport);
      } catch {
        // corrupted storage — start fresh
      }
      await loadData();
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadData = useCallback(async () => {
    const [appList, snap] = await Promise.all([fetchInstalledApps(), fetchDeviceSnapshot()]);
    setApps(appList);
    setSnapshot(snap);
  }, []);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }, [loadData]);

  const persistExcluded = useCallback((next: Set<string>) => {
    void AsyncStorage.setItem(KEYS.excluded, JSON.stringify([...next])).catch(() => {});
  }, []);

  const persistStopped = useCallback((next: Set<string>) => {
    void AsyncStorage.setItem(KEYS.stopped, JSON.stringify([...next])).catch(() => {});
  }, []);

  const toggleExcluded = useCallback(
    (pkg: string) => {
      setExcluded((prev) => {
        const next = new Set(prev);
        if (next.has(pkg)) next.delete(pkg);
        else next.add(pkg);
        persistExcluded(next);
        return next;
      });
      vibrate("light", settingsRef.current.haptics);
    },
    [persistExcluded]
  );

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      void AsyncStorage.setItem(KEYS.settings, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const isEligible = useCallback(
    (app: InstalledAppInfo) => {
      if (excluded.has(app.pkg)) return false;
      if (PROTECTED_PACKAGES.has(app.pkg)) return false;
      if (settings.excludeSystem && app.isSystem) return false;
      return true;
    },
    [excluded, settings.excludeSystem]
  );

  const stopOne = useCallback(
    async (pkg: string) => {
      const app = apps.find((a) => a.pkg === pkg);
      if (!app) return;
      vibrate("medium", settingsRef.current.haptics);
      const ok = await killOne(pkg);
      if (ok || !snapshot?.isNative) {
        setStoppedPkgs((prev) => {
          const next = new Set(prev);
          next.add(pkg);
          persistStopped(next);
          return next;
        });
        setApps((prev) =>
          prev.map((a) => (a.pkg === pkg ? { ...a, running: false, stopped: true } : a))
        );
      }
    },
    [apps, persistStopped, snapshot]
  );

  const wakeOne = useCallback(
    async (pkg: string) => {
      // "Wake" = user opens the app again; it leaves the stopped set.
      setStoppedPkgs((prev) => {
        const next = new Set(prev);
        next.delete(pkg);
        persistStopped(next);
        return next;
      });
      setApps((prev) =>
        prev.map((a) => (a.pkg === pkg ? { ...a, running: true, stopped: false } : a))
      );
    },
    [persistStopped]
  );

  const stopAll = useCallback(async () => {
    if (cleaningRef.current) return;
    cleaningRef.current = true;
    const started = Date.now();
    const hapticsOn = settingsRef.current.haptics;
    vibrate("medium", hapticsOn);
    setCleanLog([]);
    setCleanProgress(0);
    setCleanPhase("scanning");

    const targets = apps.filter((a) => a.running && isEligible(a));
    const skipped = apps.filter((a) => a.running && !isEligible(a)).length;

    const pushLog = (line: string) =>
      setCleanLog((prev) => [...prev.slice(-5), line]);

    pushLog("جاري فحص تطبيقات الخلفية النشطة…");
    // Brief scan animation so the user sees the work happening.
    await new Promise((r) => setTimeout(r, 650));
    setCleanPhase("stopping");
    setCleanProgress(0.12);
    pushLog(`وجدنا ${targets.length} تطبيقاً يعمل في الخلفية`);

    const BATCH = 6;
    for (let i = 0; i < targets.length; i += BATCH) {
      const batch = targets.slice(i, i + BATCH);
      await killMany(batch.map((a) => a.pkg));
      setStoppedPkgs((prev) => {
        const next = new Set(prev);
        batch.forEach((a) => next.add(a.pkg));
        persistStopped(next);
        return next;
      });
      setApps((prev) =>
        prev.map((a) =>
          batch.some((b) => b.pkg === a.pkg) ? { ...a, running: false, stopped: true } : a
        )
      );
      setCleanProgress(0.12 + (0.78 * (i + batch.length)) / Math.max(1, targets.length));
      pushLog(`تم إيقاف: ${batch.map((a) => a.label).join("، ")}`);
      await new Promise((r) => setTimeout(r, 260));
    }

    if (targets.length === 0) {
      pushLog("لا توجد تطبيقات خلفية نشطة — جهازك نظيف بالفعل");
      await new Promise((r) => setTimeout(r, 500));
    }

    const freedRamMb = targets.reduce((s, a) => s + a.ramMb, 0);
    const savedBatteryPct = Math.round(
      targets.reduce((s, a) => s + a.batteryPct, 0) * 10
    ) / 10;
    const report: CleanReport = {
      at: Date.now(),
      stoppedCount: targets.length,
      skippedCount: skipped,
      freedRamMb,
      savedBatteryPct,
      durationMs: Date.now() - started,
    };
    setLastClean(report);
    void AsyncStorage.setItem(KEYS.lastClean, JSON.stringify(report)).catch(() => {});
    setCleanProgress(1);
    setCleanPhase("done");
    pushLog("اكتمل التنظيف — لن تعمل التطبيقات الموقوفة حتى تفتحها بنفسك");
    vibrate("success", hapticsOn);
    if (settingsRef.current.notifyAfterClean && report.stoppedCount > 0) {
      void sendCleanNotification(report);
    }
    // Keep the success state visible briefly, then return to idle.
    setTimeout(() => {
      setCleanPhase("idle");
      setCleanProgress(0);
      cleaningRef.current = false;
    }, 4200);
  }, [apps, isEligible, persistStopped]);

  const openSettingsFor = useCallback(
    async (pkg: string) => {
      const ok = await openAppSettings(pkg);
      if (!ok) vibrate("error", settingsRef.current.haptics);
      return ok;
    },
    []
  );

  const resetSimulation = useCallback(async () => {
    setStoppedPkgs(new Set());
    persistStopped(new Set());
    setApps((prev) => prev.map((a) => ({ ...a, running: a.bgMinutes > 0, stopped: false })));
    await loadData();
  }, [loadData, persistStopped]);

  const runningApps = useMemo(
    () => apps.filter((a) => a.running && !stoppedPkgs.has(a.pkg)),
    [apps, stoppedPkgs]
  );
  const stoppedApps = useMemo(
    () => apps.filter((a) => stoppedPkgs.has(a.pkg) || a.stopped),
    [apps, stoppedPkgs]
  );
  const totalDrainPct = useMemo(
    () => Math.round(runningApps.reduce((s, a) => s + a.batteryPct, 0) * 10) / 10,
    [runningApps]
  );
  const totalBgRamMb = useMemo(
    () => runningApps.reduce((s, a) => s + a.ramMb, 0),
    [runningApps]
  );

  const value: AppStateValue = {
    apps,
    snapshot,
    loading,
    refreshing,
    excluded,
    stoppedPkgs,
    settings,
    lastClean,
    cleanPhase,
    cleanProgress,
    cleanLog,
    runningApps,
    stoppedApps,
    totalDrainPct,
    totalBgRamMb,
    refresh,
    stopAll,
    stopOne,
    wakeOne,
    toggleExcluded,
    updateSettings,
    openSettingsFor,
    resetSimulation,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState(): AppStateValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAppState must be used within AppStateProvider");
  return ctx;
}
