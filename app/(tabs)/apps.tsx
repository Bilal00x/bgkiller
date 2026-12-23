import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppRow, UI } from "@/components/bg-ui";
import { useAppState } from "@/lib/app-state";
import type { InstalledAppInfo } from "@/lib/native-bgkiller";

type Filter = "all" | "running" | "stopped" | "excluded" | "heavy";
type Sort = "drain" | "ram" | "recent" | "name";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "الكل" },
  { key: "running", label: "تعمل في الخلفية" },
  { key: "stopped", label: "متوقفة" },
  { key: "heavy", label: "الأعلى استهلاكاً" },
  { key: "excluded", label: "الاستثناءات" },
];

const SORTS: { key: Sort; label: string }[] = [
  { key: "drain", label: "الأكثر استهلاكاً" },
  { key: "ram", label: "الأعلى ذاكرة" },
  { key: "recent", label: "الأحدث استخداماً" },
  { key: "name", label: "الاسم" },
];

export default function AppsScreen() {
  const insets = useSafeAreaInsets();
  const {
    apps,
    loading,
    excluded,
    stoppedPkgs,
    stopOne,
    wakeOne,
    toggleExcluded,
    openSettingsFor,
    stopAll,
    cleanPhase,
  } = useAppState();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("drain");

  const busy = cleanPhase === "scanning" || cleanPhase === "stopping";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = apps.filter((a) => {
      if (q && !a.label.toLowerCase().includes(q) && !a.pkg.toLowerCase().includes(q)) return false;
      const stopped = stoppedPkgs.has(a.pkg) || !!a.stopped;
      const running = a.running && !stopped;
      switch (filter) {
        case "running":
          return running;
        case "stopped":
          return stopped;
        case "excluded":
          return excluded.has(a.pkg);
        case "heavy":
          return running && a.batteryPct >= 4;
        default:
          return true;
      }
    });
    list = [...list].sort((a, b) => {
      switch (sort) {
        case "ram":
          return b.ramMb - a.ramMb;
        case "recent":
          return b.lastUsedMs - a.lastUsedMs;
        case "name":
          return a.label.localeCompare(b.label, "ar");
        default:
          return b.batteryPct - a.batteryPct;
      }
    });
    return list;
  }, [apps, query, filter, sort, excluded, stoppedPkgs]);

  const runningCount = apps.filter((a) => a.running && !stoppedPkgs.has(a.pkg) && !a.stopped).length;

  const renderItem = ({ item }: { item: InstalledAppInfo }) => (
    <AppRow
      app={item}
      excluded={excluded.has(item.pkg)}
      stopped={stoppedPkgs.has(item.pkg) || !!item.stopped}
      onStop={(pkg) => void stopOne(pkg)}
      onWake={(pkg) => void wakeOne(pkg)}
      onToggleExclude={toggleExcluded}
      onOpenSettings={(pkg) => void openSettingsFor(pkg)}
    />
  );

  return (
    <View style={styles.screen}>
      <View style={[styles.head, { paddingTop: insets.top + 14 }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>تطبيقات الخلفية</Text>
          <Text style={styles.subtitle}>
            {runningCount > 0
              ? `${runningCount} تطبيق يعمل في الخلفية الآن`
              : "لا توجد تطبيقات تعمل في الخلفية"}
          </Text>
        </View>
        <Pressable
          disabled={busy || runningCount === 0}
          onPress={() => void stopAll()}
          style={({ pressed }) => [
            styles.headStop,
            (busy || runningCount === 0) && { opacity: 0.45 },
            pressed && { opacity: 0.8 },
          ]}
        >
          {busy ? (
            <ActivityIndicator size="small" color="#052E16" />
          ) : (
            <Ionicons name="power" size={16} color="#052E16" />
          )}
          <Text style={styles.headStopText}>إيقاف الكل</Text>
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={19} color={UI.faint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="ابحث باسم التطبيق…"
          placeholderTextColor={UI.faint}
          style={styles.searchInput}
          returnKeyType="search"
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10}>
            <Ionicons name="close-circle" size={19} color={UI.muted} />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.chipsRow}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              onPress={() => setFilter(f.key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.sortRow}>
        <Text style={styles.sortLabel}>ترتيب حسب:</Text>
        {SORTS.map((s) => {
          const active = sort === s.key;
          return (
            <Pressable key={s.key} onPress={() => setSort(s.key)} style={styles.sortItem}>
              <Text style={[styles.sortText, active && styles.sortTextActive]}>{s.label}</Text>
              {active ? <View style={styles.sortDot} /> : null}
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={UI.green} />
          <Text style={styles.centerText}>جاري قراءة تطبيقات جهازك…</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.pkg}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="apps-outline" size={36} color={UI.faint} />
              <Text style={styles.emptyTitle}>لا توجد نتائج</Text>
              <Text style={styles.emptyText}>
                جرّب تغيير كلمة البحث أو الفلتر الحالي لعرض باقي التطبيقات.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.bg, paddingHorizontal: 18 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12 },
  title: { fontSize: 22, fontWeight: "800", color: UI.text },
  subtitle: { fontSize: 12.5, color: UI.muted, marginTop: 3 },
  headStop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: UI.green,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 999,
  },
  headStopText: { fontSize: 13, fontWeight: "800", color: "#052E16" },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 50,
  },
  searchInput: { flex: 1, fontSize: 15, color: UI.text, textAlign: "right" },
  chipsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingVertical: 14 },
  chip: {
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: UI.green, borderColor: UI.green },
  chipText: { fontSize: 12.5, fontWeight: "700", color: UI.muted },
  chipTextActive: { color: "#052E16" },
  sortRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 14, paddingBottom: 12 },
  sortLabel: { fontSize: 12, color: UI.faint, fontWeight: "700" },
  sortItem: { alignItems: "center", gap: 4 },
  sortText: { fontSize: 12.5, color: UI.muted, fontWeight: "600" },
  sortTextActive: { color: UI.green, fontWeight: "800" },
  sortDot: { width: 16, height: 3, borderRadius: 2, backgroundColor: UI.green },
  listContent: { gap: 12, paddingBottom: 28 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14 },
  centerText: { fontSize: 14, color: UI.muted },
  empty: { alignItems: "center", gap: 8, paddingVertical: 56, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: UI.text },
  emptyText: { fontSize: 13, color: UI.muted, textAlign: "center", lineHeight: 19 },
});
