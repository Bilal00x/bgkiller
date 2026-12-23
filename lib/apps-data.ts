/**
 * Realistic simulated dataset for web preview / Expo Go.
 * On a real Android build the native BgKiller module replaces this data
 * with the actually installed apps, memory and battery readings.
 * Values are estimates and the UI labels them as such.
 */

export type AppCategory =
  | "تواصل"
  | "ترفيه"
  | "أدوات"
  | "تسوق"
  | "عمل"
  | "نظام"
  | "ألعاب"
  | "أخبار"
  | "تعليم";

export interface SimAppSeed {
  pkg: string;
  nameAr: string;
  nameEn: string;
  category: AppCategory;
  /** 0..1 background drain tendency */
  drain: number;
  /** typical RAM usage in MB while in background */
  ramMb: number;
  /** minutes of background activity today */
  bgMinutes: number;
  /** minutes since last used */
  lastUsedMinutesAgo: number;
  system?: boolean;
  /** app icon background color (hex) */
  color: string;
  /** short latin glyph rendered inside the avatar */
  glyph: string;
}

export const SIM_APPS: SimAppSeed[] = [
  { pkg: "com.whatsapp", nameAr: "واتساب", nameEn: "WhatsApp", category: "تواصل", drain: 0.82, ramMb: 186, bgMinutes: 412, lastUsedMinutesAgo: 4, color: "#22C55E", glyph: "W" },
  { pkg: "com.facebook.katana", nameAr: "فيسبوك", nameEn: "Facebook", category: "تواصل", drain: 0.9, ramMb: 248, bgMinutes: 520, lastUsedMinutesAgo: 18, color: "#3B82F6", glyph: "f" },
  { pkg: "com.instagram.android", nameAr: "إنستغرام", nameEn: "Instagram", category: "تواصل", drain: 0.78, ramMb: 212, bgMinutes: 366, lastUsedMinutesAgo: 26, color: "#EC4899", glyph: "IG" },
  { pkg: "com.google.android.youtube", nameAr: "يوتيوب", nameEn: "YouTube", category: "ترفيه", drain: 0.71, ramMb: 174, bgMinutes: 298, lastUsedMinutesAgo: 9, color: "#EF4444", glyph: "▶" },
  { pkg: "com.spotify.music", nameAr: "سبوتيفاي", nameEn: "Spotify", category: "ترفيه", drain: 0.44, ramMb: 132, bgMinutes: 240, lastUsedMinutesAgo: 55, color: "#10B981", glyph: "S" },
  { pkg: "com.netflix.mediaclient", nameAr: "نتفليكس", nameEn: "Netflix", category: "ترفيه", drain: 0.52, ramMb: 158, bgMinutes: 120, lastUsedMinutesAgo: 180, color: "#DC2626", glyph: "N" },
  { pkg: "org.telegram.messenger", nameAr: "تيليغرام", nameEn: "Telegram", category: "تواصل", drain: 0.66, ramMb: 148, bgMinutes: 310, lastUsedMinutesAgo: 12, color: "#0EA5E9", glyph: "✈" },
  { pkg: "com.google.android.apps.maps", nameAr: "خرائط جوجل", nameEn: "Maps", category: "أدوات", drain: 0.58, ramMb: 164, bgMinutes: 96, lastUsedMinutesAgo: 140, color: "#F59E0B", glyph: "M" },
  { pkg: "com.google.android.gm", nameAr: "جي ميل", nameEn: "Gmail", category: "عمل", drain: 0.49, ramMb: 121, bgMinutes: 205, lastUsedMinutesAgo: 33, color: "#F97316", glyph: "✉" },
  { pkg: "com.amazon.mShop.android.shopping", nameAr: "أمازون", nameEn: "Amazon", category: "تسوق", drain: 0.39, ramMb: 142, bgMinutes: 88, lastUsedMinutesAgo: 260, color: "#F59E0B", glyph: "a" },
  { pkg: "com.shopee.ph", nameAr: "شوبي", nameEn: "Shopee", category: "تسوق", drain: 0.43, ramMb: 118, bgMinutes: 74, lastUsedMinutesAgo: 320, color: "#F97316", glyph: "S" },
  { pkg: "com.tiktok", nameAr: "تيك توك", nameEn: "TikTok", category: "ترفيه", drain: 0.85, ramMb: 226, bgMinutes: 445, lastUsedMinutesAgo: 7, color: "#111827", glyph: "♪" },
  { pkg: "com.google.android.apps.docs", nameAr: "مستندات جوجل", nameEn: "Docs", category: "عمل", drain: 0.28, ramMb: 96, bgMinutes: 42, lastUsedMinutesAgo: 480, color: "#3B82F6", glyph: "D" },
  { pkg: "com.microsoft.teams", nameAr: "مايكروسوفت تيمز", nameEn: "Teams", category: "عمل", drain: 0.47, ramMb: 138, bgMinutes: 160, lastUsedMinutesAgo: 95, color: "#6366F1", glyph: "T" },
  { pkg: "com.bbc.news", nameAr: "أخبار BBC", nameEn: "BBC News", category: "أخبار", drain: 0.31, ramMb: 84, bgMinutes: 58, lastUsedMinutesAgo: 540, color: "#DC2626", glyph: "B" },
  { pkg: "com.pubg.newstate", nameAr: "ببجي موبايل", nameEn: "PUBG Mobile", category: "ألعاب", drain: 0.64, ramMb: 268, bgMinutes: 130, lastUsedMinutesAgo: 210, color: "#F59E0B", glyph: "P" },
  { pkg: "com.king.candycrushsaga", nameAr: "كاندي كراش", nameEn: "Candy Crush", category: "ألعاب", drain: 0.22, ramMb: 92, bgMinutes: 36, lastUsedMinutesAgo: 900, color: "#EC4899", glyph: "C" },
  { pkg: "com.google.android.calendar", nameAr: "تقويم جوجل", nameEn: "Calendar", category: "أدوات", drain: 0.18, ramMb: 68, bgMinutes: 64, lastUsedMinutesAgo: 120, color: "#22C55E", glyph: "31" },
  { pkg: "com.android.chrome", nameAr: "كروم", nameEn: "Chrome", category: "أدوات", drain: 0.55, ramMb: 196, bgMinutes: 187, lastUsedMinutesAgo: 15, color: "#EAB308", glyph: "C" },
  { pkg: "com.google.android.apps.photos", nameAr: "صور جوجل", nameEn: "Photos", category: "أدوات", drain: 0.36, ramMb: 104, bgMinutes: 92, lastUsedMinutesAgo: 300, color: "#F97316", glyph: "◉" },
  { pkg: "com.sec.android.app.shealth", nameAr: "صحة سامسونج", nameEn: "Samsung Health", category: "نظام", drain: 0.26, ramMb: 78, bgMinutes: 150, lastUsedMinutesAgo: 60, system: true, color: "#6366F1", glyph: "♥" },
  { pkg: "com.android.systemui", nameAr: "واجهة النظام", nameEn: "System UI", category: "نظام", drain: 0.33, ramMb: 112, bgMinutes: 720, lastUsedMinutesAgo: 0, system: true, color: "#64748B", glyph: "⚙" },
  { pkg: "com.google.android.apps.weather", nameAr: "طقس جوجل", nameEn: "Weather", category: "أخبار", drain: 0.15, ramMb: 54, bgMinutes: 28, lastUsedMinutesAgo: 660, color: "#38BDF8", glyph: "☀" },
  { pkg: "com.duolingo", nameAr: "دولينجو", nameEn: "Duolingo", category: "تعليم", drain: 0.29, ramMb: 98, bgMinutes: 51, lastUsedMinutesAgo: 420, color: "#84CC16", glyph: "D" },
];

/** Deterministic pseudo-random from a seed string (stable across reloads). */
export function seededRandom(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // xorshift-ish finalizer
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519);
  h ^= h >>> 13;
  return ((h >>> 0) % 100000) / 100000;
}

export function estimatedBatteryPct(seed: SimAppSeed): number {
  // Rough estimate: drain weighted by background minutes.
  const raw = seed.drain * (seed.bgMinutes / 60) * 1.35;
  return Math.max(1, Math.min(24, Math.round(raw * 10) / 10));
}

export function formatRam(mb: number): string {
  if (mb < 1024) return `${Math.round(mb)} MB`;
  return `${(mb / 1024).toFixed(1).replace(/\.0$/, "")} GB`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 1) return "الآن";
  if (minutes < 60) return `منذ ${Math.round(minutes)} دقيقة`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h < 24) return m > 0 ? `منذ ${h} س ${m} د` : `منذ ${h} ساعة`;
  const d = Math.floor(h / 24);
  return `منذ ${d} يوم`;
}

export function formatBgTime(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)} دقيقة في الخلفية`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h} س ${m} د في الخلفية` : `${h} ساعة في الخلفية`;
}
