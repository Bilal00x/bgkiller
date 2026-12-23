import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

import { formatBgTime, formatDuration, formatRam } from "@/lib/apps-data";
import { simSeedFor, type InstalledAppInfo } from "@/lib/native-bgkiller";

/* ---------------------------------- theme ---------------------------------- */

export const UI = {
  bg: "#0B1220",
  bgSoft: "#0F172A",
  card: "#16213A",
  cardBorder: "#26365A",
  text: "#F1F5F9",
  muted: "#94A3B8",
  faint: "#64748B",
  green: "#22C55E",
  greenDark: "#16A34A",
  greenSoft: "rgba(34,197,94,0.14)",
  amber: "#F59E0B",
  red: "#EF4444",
  blue: "#38BDF8",
} as const;

export function drainColor(pct: number): string {
  if (pct >= 8) return UI.red;
  if (pct >= 4) return UI.amber;
  return UI.green;
}

export function drainLabel(pct: number): string {
  if (pct >= 8) return "استهلاك مرتفع";
  if (pct >= 4) return "استهلاك متوسط";
  return "استهلاك خفيف";
}

/* ------------------------------- battery ring ------------------------------ */

export function BatteryRing({
  level,
  size = 168,
  stroke = 11,
}: {
  level: number;
  size?: number;
  stroke?: number;
}) {
  const animated = useRef(new Animated.Value(0)).current;
  const clamped = Math.max(0, Math.min(100, level));
  useEffect(() => {
    Animated.timing(animated, {
      toValue: clamped,
      duration: 1100,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [clamped, animated]);

  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const color = clamped <= 20 ? UI.red : clamped <= 45 ? UI.amber : UI.green;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={{
          position: "absolute",
          width: size,
          height: size,
          transform: [{ rotate: "-90deg" }],
        }}
      >
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke="rgba(148,163,184,0.18)"
            strokeWidth={stroke}
            fill="none"
          />
          <AnimatedCircle
            animated={animated}
            r={r}
            circumference={circumference}
            stroke={stroke}
            color={color}
            cx={size / 2}
            cy={size / 2}
          />
        </Svg>
      </Animated.View>
      <Text style={{ fontSize: 34, fontWeight: "800", color: UI.text }}>{Math.round(clamped)}%</Text>
      <Text style={{ fontSize: 12, color: UI.muted, marginTop: 2 }}>البطارية الآن</Text>
    </View>
  );
}

function AnimatedCircle({
  animated,
  r,
  circumference,
  stroke,
  color,
  cx,
  cy,
}: {
  animated: Animated.Value;
  r: number;
  circumference: number;
  stroke: number;
  color: string;
  cx: number;
  cy: number;
}) {
  const dashOffset = animated.interpolate({
    inputRange: [0, 100],
    outputRange: [circumference, 0],
  });
  const AnimatedSvgCircle = Animated.createAnimatedComponent(Circle);
  return (
    <AnimatedSvgCircle
      cx={cx}
      cy={cy}
      r={r}
      stroke={color}
      strokeWidth={stroke}
      fill="none"
      strokeLinecap="round"
      strokeDasharray={circumference}
      strokeDashoffset={dashOffset}
    />
  );
}

/* -------------------------------- app avatar ------------------------------- */

const GLYPH_COLORS: Record<string, string> = {
  "com.whatsapp": "#25D366",
  "com.facebook.katana": "#1877F2",
  "com.instagram.android": "#E1306C",
  "com.google.android.youtube": "#FF0000",
  "org.telegram.messenger": "#229ED9",
  "com.tiktok": "#161823",
};

export function AppAvatar({ app, size = 52 }: { app: InstalledAppInfo; size?: number }) {
  const seed = simSeedFor(app.pkg);
  const bg = GLYPH_COLORS[app.pkg] ?? seed?.color ?? "#334155";
  const glyph = seed?.glyph ?? app.label.trim().charAt(0) ?? "•";
  const fontSize = size * (glyph.length > 1 ? 0.32 : 0.42);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: "#FFFFFF", fontSize, fontWeight: "800" }}>{glyph}</Text>
    </View>
  );
}

/* --------------------------------- meter bar -------------------------------- */

export function MeterBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <View style={styles.meterTrack}>
      <View style={[styles.meterFill, { width: `${pct}%`, backgroundColor: color }]} />
    </View>
  );
}

/* ---------------------------------- switches --------------------------------- */

export function SwitchRow({
  icon,
  title,
  subtitle,
  value,
  onValueChange,
  disabled,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={[styles.row, disabled && { opacity: 0.45 }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={UI.green} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled: !!disabled }}
        disabled={disabled}
        onPress={() => onValueChange(!value)}
        style={[styles.switchTrack, value && styles.switchTrackOn]}
      >
        <View style={[styles.switchThumb, value && styles.switchThumbOn]} />
      </Pressable>
    </View>
  );
}

export function ActionRow({
  icon,
  title,
  subtitle,
  onPress,
  iconColor = UI.green,
  chevron = true,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  iconColor?: string;
  chevron?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={styles.rowIcon}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSub}>{subtitle}</Text> : null}
      </View>
      {chevron ? <Ionicons name="chevron-back" size={18} color={UI.faint} /> : null}
    </Pressable>
  );
}

/* -------------------------------- app list row -------------------------------- */

export function AppRow({
  app,
  excluded,
  stopped,
  onStop,
  onWake,
  onToggleExclude,
  onOpenSettings,
}: {
  app: InstalledAppInfo;
  excluded: boolean;
  stopped: boolean;
  onStop: (pkg: string) => void;
  onWake: (pkg: string) => void;
  onToggleExclude: (pkg: string) => void;
  onOpenSettings: (pkg: string) => void;
}) {
  const color = drainColor(app.batteryPct);
  const lastUsed = app.lastUsedMs ? formatDuration((Date.now() - app.lastUsedMs) / 60000) : "غير معروف";
  return (
    <View style={[styles.card, stopped && styles.cardStopped]}>
      <View style={styles.cardTop}>
        <AppAvatar app={app} />
        <View style={{ flex: 1, marginRight: 4 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <Text style={styles.appName} numberOfLines={1}>
              {app.label}
            </Text>
            {app.isSystem ? <Text style={styles.tag}>نظام</Text> : null}
            {excluded ? <Text style={[styles.tag, styles.tagGreen]}>مستثنى</Text> : null}
            {stopped ? (
              <Text style={[styles.tag, styles.tagRed]}>متوقف</Text>
            ) : (
              <Text style={[styles.tag, styles.tagAmber]}>يعمل في الخلفية</Text>
            )}
          </View>
          <Text style={styles.appMeta} numberOfLines={1}>
            {formatBgTime(app.bgMinutes)} • آخر استخدام {lastUsed}
          </Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.statLabel}>بطارية اليوم</Text>
          <Text style={[styles.statValue, { color }]}>≈ {app.batteryPct}%</Text>
          <MeterBar value={app.batteryPct} max={16} color={color} />
        </View>
        <View style={styles.statDivider} />
        <View style={{ flex: 1 }}>
          <Text style={styles.statLabel}>ذاكرة في الخلفية</Text>
          <Text style={styles.statValue}>{formatRam(app.ramMb)}</Text>
          <MeterBar value={app.ramMb} max={300} color={UI.blue} />
        </View>
      </View>

      <View style={styles.actionsRow}>
        {stopped ? (
          <Pressable
            onPress={() => onWake(app.pkg)}
            style={({ pressed }) => [styles.btn, styles.btnGreen, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="play" size={16} color="#052E16" />
            <Text style={styles.btnTextDark}>تشغيل عند فتحه</Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => onStop(app.pkg)}
            style={({ pressed }) => [styles.btn, styles.btnRed, pressed && { opacity: 0.8 }]}
            disabled={excluded}
          >
            <Ionicons name="stop-circle-outline" size={17} color="#FFFFFF" />
            <Text style={styles.btnTextLight}>إيقاف الآن</Text>
          </Pressable>
        )}
        <Pressable
          onPress={() => onToggleExclude(app.pkg)}
          style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name={excluded ? "checkmark-done" : "shield-outline"} size={16} color={UI.text} />
          <Text style={styles.btnTextLight}>{excluded ? "مستثنى ✓" : "استثناء"}</Text>
        </Pressable>
        <Pressable
          onPress={() => onOpenSettings(app.pkg)}
          style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="settings-outline" size={16} color={UI.text} />
          <Text style={styles.btnTextLight}>إعدادات التطبيق</Text>
        </Pressable>
      </View>
    </View>
  );
}

/* --------------------------------- stat tile --------------------------------- */

export function StatTile({
  icon,
  value,
  label,
  color = UI.green,
  style,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  value: string;
  label: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.tile, style]}>
      <View style={[styles.tileIcon, { backgroundColor: color + "22" }]}>
        <Ionicons name={icon} size={19} color={color} />
      </View>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

/* ---------------------------------- styles ----------------------------------- */

const styles = StyleSheet.create({
  meterTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(148,163,184,0.22)",
    overflow: "hidden",
    marginTop: 6,
  },
  meterFill: { height: "100%", borderRadius: 3 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 4,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: UI.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 15, fontWeight: "700", color: UI.text },
  rowSub: { fontSize: 12, color: UI.muted, marginTop: 2, lineHeight: 17 },
  switchTrack: {
    width: 52,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(148,163,184,0.35)",
    padding: 3,
    justifyContent: "center",
  },
  switchTrackOn: { backgroundColor: UI.green },
  switchThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-start",
  },
  switchThumbOn: { alignSelf: "flex-end" },
  card: {
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 20,
    padding: 16,
    gap: 14,
  },
  cardStopped: { opacity: 0.62 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  appName: { fontSize: 16, fontWeight: "800", color: UI.text },
  appMeta: { fontSize: 12, color: UI.muted, marginTop: 3 },
  tag: {
    fontSize: 10,
    fontWeight: "700",
    color: UI.muted,
    backgroundColor: "rgba(148,163,184,0.16)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: "hidden",
  },
  tagGreen: { color: UI.green, backgroundColor: UI.greenSoft },
  tagRed: { color: "#FCA5A5", backgroundColor: "rgba(239,68,68,0.16)" },
  tagAmber: { color: "#FCD34D", backgroundColor: "rgba(245,158,11,0.16)" },
  statsRow: { flexDirection: "row", gap: 14 },
  statLabel: { fontSize: 11, color: UI.muted, fontWeight: "600" },
  statValue: { fontSize: 16, fontWeight: "800", color: UI.text, marginTop: 3 },
  statDivider: { width: 1, backgroundColor: UI.cardBorder },
  actionsRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 999,
  },
  btnGreen: { backgroundColor: UI.green },
  btnRed: { backgroundColor: UI.red },
  btnGhost: { backgroundColor: "rgba(148,163,184,0.16)" },
  btnTextDark: { fontSize: 13, fontWeight: "800", color: "#052E16" },
  btnTextLight: { fontSize: 13, fontWeight: "700", color: "#FFFFFF" },
  tile: {
    flex: 1,
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 18,
    padding: 14,
    gap: 4,
  },
  tileIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  tileValue: { fontSize: 19, fontWeight: "800", color: UI.text },
  tileLabel: { fontSize: 11.5, color: UI.muted, lineHeight: 16 },
});
