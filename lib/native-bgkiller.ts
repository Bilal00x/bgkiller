import { NativeModules, Platform } from "react-native";

import {
  SIM_APPS,
  estimatedBatteryPct,
  seededRandom,
  type SimAppSeed,
} from "./apps-data";

export interface InstalledAppInfo {
  pkg: string;
  label: string;
  /** Estimated battery drain today, percent of full charge (0..30). */
  batteryPct: number;
  /** RAM used while in background, MB. */
  ramMb: number;
  /** Minutes active in background today. */
  bgMinutes: number;
  /** Epoch ms of last use, 0 when unknown. */
  lastUsedMs: number;
  isSystem: boolean;
  /** True when the app currently has a running background process. */
  running: boolean;
  /** From the native module: true when Android reports it stopped. */
  stopped?: boolean;
}

export interface DeviceSnapshot {
  batteryLevel: number; // 0..100
  batteryState: "charging" | "discharging" | "full" | "unknown";
  totalRamMb: number;
  usedRamMb: number;
  isNative: boolean;
  usageAccessGranted: boolean;
}

interface NativeBgKiller {
  getInstalledApps(): Promise<InstalledAppInfo[]>;
  getDeviceSnapshot(): Promise<DeviceSnapshot>;
  killBackground(pkg: string): Promise<boolean>;
  killAllBackground(pkgs: string[]): Promise<number>;
  openAppSettings(pkg: string): Promise<boolean>;
  openUsageAccessSettings(): Promise<boolean>;
  openBatteryOptimizationSettings(): Promise<boolean>;
  openAllAppsSettings(): Promise<boolean>;
  requestIgnoreBatteryOptimizations(): Promise<boolean>;
  launchApp(pkg: string): Promise<boolean>;
  hasUsageAccess(): Promise<boolean>;
}

const native: NativeBgKiller | null =
  Platform.OS === "android" ? (NativeModules.BgKiller as NativeBgKiller | undefined) ?? null : null;

export const IS_NATIVE_ANDROID = native !== null;

/** Packages that must never be killed by the app itself (launcher/system critical). */
export const PROTECTED_PACKAGES = new Set([
  "android",
  "com.android.systemui",
  "com.google.android.apps.nexuslauncher",
  "com.android.launcher",
  "com.android.launcher3",
  "com.sec.android.app.launcher",
]);

function simAppToInfo(seed: SimAppSeed, now: number): InstalledAppInfo {
  return {
    pkg: seed.pkg,
    label: seed.nameAr,
    batteryPct: estimatedBatteryPct(seed),
    ramMb: seed.ramMb,
    bgMinutes: seed.bgMinutes,
    lastUsedMs: now - seed.lastUsedMinutesAgo * 60_000,
    isSystem: !!seed.system,
    running: seed.bgMinutes > 0,
  };
}

/** Seed metadata used for avatars/colors in simulation mode. */
export function simSeedFor(pkg: string): SimAppSeed | undefined {
  return SIM_APPS.find((a) => a.pkg === pkg);
}

export async function fetchInstalledApps(): Promise<InstalledAppInfo[]> {
  if (native) {
    try {
      const apps = await native.getInstalledApps();
      if (apps && apps.length > 0) return apps;
    } catch {
      // fall through to simulation
    }
  }
  const now = Date.now();
  return SIM_APPS.map((s) => simAppToInfo(s, now));
}

export async function fetchDeviceSnapshot(): Promise<DeviceSnapshot> {
  if (native) {
    try {
      return await native.getDeviceSnapshot();
    } catch {
      // fall through
    }
  }
  // Simulation: battery slowly varies per minute, deterministic per reload minute.
  const minuteSeed = Math.floor(Date.now() / 60_000);
  const jitter = seededRandom(`battery-${minuteSeed}`) * 8 - 4;
  const level = Math.max(12, Math.min(96, Math.round(64 + jitter)));
  return {
    batteryLevel: level,
    batteryState: "discharging",
    totalRamMb: 8192,
    usedRamMb: 5120,
    isNative: false,
    usageAccessGranted: false,
  };
}

export async function killOne(pkg: string): Promise<boolean> {
  if (native) {
    try {
      return await native.killBackground(pkg);
    } catch {
      return false;
    }
  }
  return true; // simulation always "succeeds"
}

export async function killMany(pkgs: string[]): Promise<number> {
  if (native && pkgs.length > 0) {
    try {
      return await native.killAllBackground(pkgs);
    } catch {
      return 0;
    }
  }
  return pkgs.length;
}

export async function openAppSettings(pkg: string): Promise<boolean> {
  if (native) {
    try {
      return await native.openAppSettings(pkg);
    } catch {
      return false;
    }
  }
  return false;
}

export async function launchInstalledApp(pkg: string): Promise<boolean> {
  if (native) {
    try {
      return await native.launchApp(pkg);
    } catch {
      return false;
    }
  }
  return true;
}

export async function openUsageAccess(): Promise<boolean> {
  if (native) {
    try {
      return await native.openUsageAccessSettings();
    } catch {
      return false;
    }
  }
  return false;
}

export async function openBatteryOptimization(): Promise<boolean> {
  if (native) {
    try {
      return await native.openBatteryOptimizationSettings();
    } catch {
      return false;
    }
  }
  return false;
}

export async function openAllAppsSettings(): Promise<boolean> {
  if (native) {
    try {
      return await native.openAllAppsSettings();
    } catch {
      return false;
    }
  }
  return false;
}

export async function requestIgnoreBattery(): Promise<boolean> {
  if (native) {
    try {
      return await native.requestIgnoreBatteryOptimizations();
    } catch {
      return false;
    }
  }
  return false;
}

export async function hasUsageAccess(): Promise<boolean> {
  if (native) {
    try {
      return await native.hasUsageAccess();
    } catch {
      return false;
    }
  }
  return false;
}
