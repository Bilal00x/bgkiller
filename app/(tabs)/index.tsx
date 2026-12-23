import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppAvatar, BatteryRing, StatTile, UI, drainColor } from "@/components/bg-ui";
import { formatRam } from "@/lib/apps-data";
import { useAppState } from "@/lib/app-state";

function timeAgo(ts: number): string {
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دقيقة`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `منذ ${h} ساعة`;
  return `منذ ${Math.floor(h / 24)} يوم`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {
    snapshot,
    loading,
    refreshing,
    refresh,
    runningApps,
    stoppedApps,
    totalDrainPct,
    totalBgRamMb,
    excluded,
    stopAll,
    cleanPhase,
    cleanProgress,
    cleanLog,
    lastClean,
    settings,
  } = useAppState();

  const busy = cleanPhase === "scanning" || cleanPhase === "stopping";
  const done = cleanPhase === "done";
  const [showLog, setShowLog] = useState(false);

  // Gentle pulse on the big button while idle.
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (busy || done) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.045,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [busy, done, pulse]);

  const topConsumers = [...runningApps].sort((a, b) => b.batteryPct - a.batteryPct).slice(0, 3);
  const batteryLevel = snapshot?.batteryLevel ?? 64;
  const eligibleCount = runningApps.filter(
    (a) => !excluded.has(a.pkg) && !(settings.excludeSystem && a.isSystem)
  ).length;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={UI.green} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoBadge}>
          <Ionicons name="shield-checkmark" size={26} color="#052E16" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>موقف تطبيقات الخلفية</Text>
          <Text style={styles.subtitle}>زر واحد يوقف كل ما يعمل في الخلفية ويستهلك بطاريتك</Text>
        </View>
        <View style={[styles.modeBadge, snapshot?.isNative && styles.modeBadgeNative]}>
          <Text style={styles.modeBadgeText}>{snapshot?.isNative ? "على الجهاز" : "معاينة"}</Text>
        </View>
      </View>

      {/* Battery + status */}
      <View style={styles.heroCard}>
        <BatteryRing level={batteryLevel} />
        <View style={{ flex: 1, gap: 12 }}>
          <View>
            <Text style={styles.heroBig}>
              {runningApps.length > 0 ? (
                <>
                  <Text style={{ color: UI.amber }}>{runningApps.length} تطبيق</Text> يعمل الآن في الخلفية
                </>
              ) : (
                "جهازك نظيف — لا شيء يعمل في الخلفية"
              )}
            </Text>
            <Text style={styles.heroSmall}>
              {runningApps.length > 0
                ? `تستهلك معاً ≈ ${totalDrainPct}% من البطارية اليوم و${formatRam(totalBgRamMb)} من الذاكرة.`
                : "كل التطبيقات الموقوفة ستبقى متوقفة حتى تفتحها بنفسك."}
            </Text>
          </View>
          <View style={styles.heroChips}>
            <View style={styles.chip}>
              <Ionicons name="battery-half-outline" size={15} color={UI.amber} />
              <Text style={styles.chipText}>≈ {totalDrainPct}% اليوم</Text>
            </View>
            <View style={styles.chip}>
              <Ionicons name="hardware-chip-outline" size={15} color={UI.blue} />
              <Text style={styles.chipText}>{formatRam(totalBgRamMb)}</Text>
            </View>
            {stoppedApps.length > 0 ? (
              <View style={[styles.chip, styles.chipGreen]}>
                <Ionicons name="pause-circle" size={15} color={UI.green} />
                <Text style={[styles.chipText, { color: UI.green }]}>{stoppedApps.length} متوقف</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {/* Big stop button */}
      <View style={styles.buttonZone}>
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="إيقاف كل تطبيقات الخلفية"
            disabled={busy || loading}
            onPress={() => {
              setShowLog(true);
              void stopAll();
            }}
            style={({ pressed }) => [
              styles.bigButton,
              busy && styles.bigButtonBusy,
              done && styles.bigButtonDone,
              pressed && !busy && { opacity: 0.88, transform: [{ scale: 0.97 }] },
            ]}
          >
            {busy ? (
              <ActivityIndicator size="large" color="#052E16" />
            ) : done ? (
              <Ionicons name="checkmark-circle" size={44} color="#052E16" />
            ) : (
              <Ionicons name="power" size={44} color="#052E16" />
            )}
            <Text style={styles.bigButtonTitle}>
              {busy
                ? cleanPhase === "scanning"
                  ? "جاري الفحص…"
                  : "جاري الإيقاف…"
                : done
                  ? "تم الإيقاف بنجاح"
                  : "إيقاف كل تطبيقات الخلفية"}
            </Text>
            <Text style={styles.bigButtonSub}>
              {busy
                ? "لحظات وننتهي"
                : done
                  ? "لن تعمل حتى تفتحها بنفسك"
                  : eligibleCount > 0
                    ? `سيتم إيقاف ${eligibleCount} تطبيق دفعة واحدة`
                    : "لا توجد تطبيقات نشطة للإيقاف"}
            </Text>
          </Pressable>
        </Animated.View>

        {busy ? (
          <View style={styles.progressWrap}>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.round(cleanProgress * 100)}%` }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(cleanProgress * 100)}%</Text>
          </View>
        ) : null}

        {(busy || done || showLog) && cleanLog.length > 0 ? (
          <View style={styles.logCard}>
            <View style={styles.logHeader}>
              <Text style={styles.logTitle}>ماذا يحدث الآن؟</Text>
              <Pressable onPress={() => setShowLog((v) => !v)}>
                <Text style={styles.logToggle}>{showLog ? "إخفاء" : "عرض"}</Text>
              </Pressable>
            </View>
            {showLog
              ? cleanLog.map((line, i) => (
                  <View key={`${i}-${line}`} style={styles.logLine}>
                    <Ionicons
                      name={i === cleanLog.length - 1 ? "chevron-back" : "checkmark-circle"}
                      size={15}
                      color={UI.green}
                    />
                    <Text style={styles.logText}>{line}</Text>
                  </View>
                ))
              : null}
          </View>
        ) : null}
      </View>

      {/* Last clean summary */}
      {lastClean && !busy ? (
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>آخر عملية تنظيف</Text>
            <Text style={styles.sectionHint}>{timeAgo(lastClean.at)}</Text>
          </View>
          <View style={styles.tilesRow}>
            <StatTile
              icon="pause-circle-outline"
              value={`${lastClean.stoppedCount}`}
              label="تطبيق تم إيقافه"
              color={UI.green}
            />
            <StatTile
              icon="hardware-chip-outline"
              value={formatRam(lastClean.freedRamMb)}
              label="ذاكرة تم تحريرها"
              color={UI.blue}
            />
            <StatTile
              icon="battery-full-outline"
              value={`≈ ${lastClean.savedBatteryPct}%`}
              label="توفير تقديري اليوم"
              color={drainColor(lastClean.savedBatteryPct)}
            />
          </View>
          {lastClean.skippedCount > 0 ? (
            <Text style={styles.skippedNote}>
              تم تخطي {lastClean.skippedCount} تطبيق لأنها في قائمة الاستثناءات أو من تطبيقات النظام.
            </Text>
          ) : null}
        </View>
      ) : null}

      {/* Top consumers */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>أكبر المستهلكين الآن</Text>
          <Text style={styles.sectionHint}>تقديري</Text>
        </View>
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator color={UI.green} />
            <Text style={styles.emptyText}>جاري تحميل تطبيقات جهازك…</Text>
          </View>
        ) : topConsumers.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="leaf-outline" size={30} color={UI.green} />
            <Text style={styles.emptyTitle}>لا شيء يعمل في الخلفية</Text>
            <Text style={styles.emptyText}>رائع! التطبيقات الموقوفة لن تستيقظ إلا عندما تفتحها بنفسك.</Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {topConsumers.map((app) => (
              <View key={app.pkg} style={styles.consumerRow}>
                <AppAvatar app={app} size={46} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.consumerName} numberOfLines={1}>
                    {app.label}
                  </Text>
                  <Text style={styles.consumerMeta}>
                    {formatRam(app.ramMb)} في الخلفية • آخر استخدام {timeAgo(app.lastUsedMs || Date.now())}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={[styles.consumerPct, { color: drainColor(app.batteryPct) }]}>
                    ≈ {app.batteryPct}%
                  </Text>
                  <Text style={styles.consumerPctLabel}>بطارية اليوم</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* Honest note */}
      <View style={styles.noteCard}>
        <Ionicons name="information-circle-outline" size={20} color={UI.blue} />
        <Text style={styles.noteText}>
          ملحوظة بصراحة: يوقف التطبيق تطبيقات الخلفية فوراً ويبقيها متوقفة حتى تفتحها، لكن أندرويد
          قد يعيد تشغيل بعض تطبيقات النظام تلقائياً. للإيقاف النهائي لأي تطبيق، افتح «إعدادات
          التطبيق» من قائمته ثم اختر «إيقاف إجباري».
        </Text>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.bg },
  content: { paddingHorizontal: 18, gap: 18 },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: UI.green,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 21, fontWeight: "800", color: UI.text },
  subtitle: { fontSize: 12.5, color: UI.muted, marginTop: 2, lineHeight: 18 },
  modeBadge: {
    backgroundColor: "rgba(245,158,11,0.16)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  modeBadgeNative: { backgroundColor: UI.greenSoft },
  modeBadgeText: { fontSize: 11, fontWeight: "700", color: UI.amber },
  heroCard: {
    flexDirection: "row",
    gap: 14,
    alignItems: "center",
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 24,
    padding: 16,
  },
  heroBig: { fontSize: 16.5, fontWeight: "800", color: UI.text, lineHeight: 24 },
  heroSmall: { fontSize: 12.5, color: UI.muted, lineHeight: 19, marginTop: 4 },
  heroChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(148,163,184,0.12)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  chipGreen: { backgroundColor: UI.greenSoft },
  chipText: { fontSize: 12, fontWeight: "700", color: UI.text },
  buttonZone: { alignItems: "center", gap: 14 },
  bigButton: {
    width: 196,
    height: 196,
    borderRadius: 98,
    backgroundColor: UI.green,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 22,
    shadowColor: UI.green,
    shadowOpacity: 0.45,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  bigButtonBusy: { backgroundColor: "#4ADE80" },
  bigButtonDone: { backgroundColor: "#4ADE80" },
  bigButtonTitle: { fontSize: 18, fontWeight: "800", color: "#052E16", textAlign: "center", lineHeight: 24 },
  bigButtonSub: { fontSize: 12, fontWeight: "600", color: "#14532D", textAlign: "center", lineHeight: 17 },
  progressWrap: { flexDirection: "row", alignItems: "center", gap: 10, width: "100%", paddingHorizontal: 6 },
  progressTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: "rgba(148,163,184,0.22)",
    overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: UI.green, borderRadius: 5 },
  progressText: { fontSize: 13, fontWeight: "800", color: UI.green, minWidth: 42, textAlign: "right" },
  logCard: {
    width: "100%",
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 18,
    padding: 14,
    gap: 8,
  },
  logHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  logTitle: { fontSize: 13.5, fontWeight: "800", color: UI.text },
  logToggle: { fontSize: 12, fontWeight: "700", color: UI.green },
  logLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  logText: { flex: 1, fontSize: 12.5, color: UI.muted, lineHeight: 18 },
  section: { gap: 12 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: UI.text },
  sectionHint: { fontSize: 12, color: UI.faint },
  tilesRow: { flexDirection: "row", gap: 10 },
  skippedNote: { fontSize: 12, color: UI.muted, lineHeight: 18 },
  emptyCard: {
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: { fontSize: 15, fontWeight: "800", color: UI.text },
  emptyText: { fontSize: 12.5, color: UI.muted, textAlign: "center", lineHeight: 18 },
  consumerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 18,
    padding: 12,
  },
  consumerName: { fontSize: 14.5, fontWeight: "800", color: UI.text },
  consumerMeta: { fontSize: 11.5, color: UI.muted, marginTop: 2 },
  consumerPct: { fontSize: 17, fontWeight: "800" },
  consumerPctLabel: { fontSize: 10.5, color: UI.faint },
  noteCard: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "rgba(56,189,248,0.09)",
    borderWidth: 1,
    borderColor: "rgba(56,189,248,0.25)",
    borderRadius: 18,
    padding: 14,
  },
  noteText: { flex: 1, fontSize: 12.5, color: "#BAE6FD", lineHeight: 19 },
});
