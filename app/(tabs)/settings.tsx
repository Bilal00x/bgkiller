import { Ionicons } from "@expo/vector-icons";
import * as Notifications from "expo-notifications";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ActionRow, AppAvatar, SwitchRow, UI } from "@/components/bg-ui";
import { useAppState } from "@/lib/app-state";
import {
  hasUsageAccess,
  openAllAppsSettings,
  openBatteryOptimization,
  openUsageAccess,
  requestIgnoreBattery,
} from "@/lib/native-bgkiller";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const {
    settings,
    updateSettings,
    excluded,
    toggleExcluded,
    apps,
    snapshot,
    resetSimulation,
    refresh,
  } = useAppState();
  const [usageAccess, setUsageAccess] = useState(false);
  const [notifGranted, setNotifGranted] = useState(false);

  const excludedApps = apps.filter((a) => excluded.has(a.pkg));

  const refreshPerms = useCallback(async () => {
    const [ua, np] = await Promise.all([
      hasUsageAccess().catch(() => false),
      Platform.OS !== "web"
        ? Notifications.getPermissionsAsync().catch(() => ({ status: "undetermined" as const }))
        : Promise.resolve({ status: "undetermined" as const }),
    ]);
    setUsageAccess(ua);
    setNotifGranted(np.status === "granted");
  }, []);

  useEffect(() => {
    void refreshPerms();
  }, [refreshPerms]);

  const unsupported = () => {
    if (Platform.OS === "web" || !snapshot?.isNative) {
      Alert.alert(
        "على الجهاز الحقيقي",
        "هذه الخطوة تعمل على نسخة أندرويد المثبتة على الهاتف. في المعاينة الحالية تعمل المحاكاة فقط."
      );
    }
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 14 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>الإعدادات</Text>
      <Text style={styles.subtitle}>تحكم كامل في كيفية عمل التنظيف وما يُستثنى منه</Text>

      {/* Behaviour */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>سلوك التطبيق</Text>
        <View style={styles.card}>
          <SwitchRow
            icon="power-outline"
            title="التشغيل التلقائي عند بدء التشغيل"
            subtitle="يجهّز التطبيق نفسه بعد تشغيل الهاتف ليبقى زر الإيقاف جاهزاً دائماً"
            value={settings.autoStart}
            onValueChange={(v) => updateSettings({ autoStart: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            icon="notifications-outline"
            title="إشعار بعد كل تنظيف"
            subtitle="يخبرك بعدد التطبيقات الموقوفة والذاكرة المحررة"
            value={settings.notifyAfterClean}
            onValueChange={(v) => updateSettings({ notifyAfterClean: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            icon="phone-portrait-outline"
            title="الاهتزاز عند الإيقاف"
            subtitle="تغذية لمسية خفيفة عند الضغط على الزر الكبير"
            value={settings.haptics}
            onValueChange={(v) => updateSettings({ haptics: v })}
          />
          <View style={styles.divider} />
          <SwitchRow
            icon="shield-outline"
            title="استثناء تطبيقات النظام تلقائياً"
            subtitle="لا يلمس التطبيق تطبيقات النظام الأساسية حتى لا يتأثر الهاتف"
            value={settings.excludeSystem}
            onValueChange={(v) => updateSettings({ excludeSystem: v })}
          />
        </View>
      </View>

      {/* Exclusions */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>الاستثناءات</Text>
          <Text style={styles.sectionHint}>
            {excludedApps.length} تطبيق مستثنى
          </Text>
        </View>
        <View style={styles.card}>
          {excludedApps.length === 0 ? (
            <View style={styles.emptyRow}>
              <Ionicons name="shield-checkmark-outline" size={22} color={UI.faint} />
              <Text style={styles.emptyText}>
                لا توجد استثناءات بعد. من قائمة التطبيقات اضغط «استثناء» لأي تطبيق تريد بقاءه يعمل
                دائماً في الخلفية (مثل المنبه أو تطبيقات المراسلة المهمة).
              </Text>
            </View>
          ) : (
            excludedApps.map((app, i) => (
              <View key={app.pkg}>
                {i > 0 ? <View style={styles.divider} /> : null}
                <View style={styles.exRow}>
                  <AppAvatar app={app} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.exName} numberOfLines={1}>
                      {app.label}
                    </Text>
                    <Text style={styles.exSub}>لن يُوقف تلقائياً أبداً</Text>
                  </View>
                  <Pressable
                    onPress={() => toggleExcluded(app.pkg)}
                    style={({ pressed }) => [styles.removeBtn, pressed && { opacity: 0.7 }]}
                  >
                    <Ionicons name="close" size={16} color="#FCA5A5" />
                    <Text style={styles.removeText}>إزالة</Text>
                  </Pressable>
                </View>
              </View>
            ))
          )}
        </View>
      </View>

      {/* Permissions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>صلاحيات النظام</Text>
        <Text style={styles.sectionSub}>
          {snapshot?.isNative
            ? "فعّل هذه الصلاحيات ليقرأ التطبيق استهلاكك الحقيقي ويوقف التطبيقات بدقة أكبر."
            : "في المعاينة الحالية تعمل المحاكاة. على الهاتف الحقيقي تفتح هذه الأزرار إعدادات أندرويد مباشرة."}
        </Text>
        <View style={styles.card}>
          <ActionRow
            icon={usageAccess ? "checkmark-circle" : "eye-outline"}
            title="الوصول إلى بيانات الاستخدام"
            subtitle={usageAccess ? "مفعّلة — يرى التطبيق التطبيقات النشطة بدقة" : "تسمح بقراءة التطبيقات العاملة واستهلاكها"}
            iconColor={usageAccess ? UI.green : UI.amber}
            onPress={() => {
              if (!snapshot?.isNative) return unsupported();
              void openUsageAccess().then(() => setTimeout(() => void refreshPerms(), 800));
            }}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="battery-charging-outline"
            title="تجاهل تحسين البطارية"
            subtitle="حتى لا يوقف أندرويد تطبيقنا نفسه في الخلفية"
            onPress={() => {
              if (!snapshot?.isNative) return unsupported();
              void requestIgnoreBattery();
            }}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="construct-outline"
            title="قيود الخلفية وتطبيقات النظام"
            subtitle="افتح إعدادات التطبيقات لضبط قيود التشغيل في الخلفية"
            onPress={() => {
              if (!snapshot?.isNative) return unsupported();
              void openBatteryOptimization();
            }}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="notifications-outline"
            title="إذن الإشعارات"
            subtitle={notifGranted ? "مفعّل" : "لإشعارك بنتيجة كل عملية تنظيف"}
            iconColor={notifGranted ? UI.green : UI.amber}
            onPress={() => {
              if (Platform.OS === "web") return unsupported();
              void Notifications.requestPermissionsAsync().then(() => void refreshPerms());
            }}
          />
        </View>
      </View>

      {/* App tools */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>أدوات التطبيق</Text>
        <View style={styles.card}>
          <ActionRow
            icon="refresh-outline"
            title="تحديث قائمة التطبيقات"
            subtitle="إعادة قراءة تطبيقات الجهاز وحالة البطارية"
            onPress={() => void refresh()}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="apps-outline"
            title="فتح إعدادات كل التطبيقات"
            subtitle="إيقاف إجباري يدوي لأي تطبيق من إعدادات أندرويد"
            onPress={() => {
              if (!snapshot?.isNative) return unsupported();
              void openAllAppsSettings();
            }}
          />
          <View style={styles.divider} />
          <ActionRow
            icon="help-circle-outline"
            title="كيف يعمل الإيقاف النهائي؟"
            subtitle="شرح بسيط لحدود أندرويد وما يستطيع التطبيق فعله"
            onPress={() =>
              Alert.alert(
                "كيف يعمل الإيقاف؟",
                "يوقف التطبيق عمليات الخلفية فوراً ويسجّلها «متوقفة» حتى تفتحها بنفسك. بعض تطبيقات النظام قد تعيد تشغيل نفسها تلقائياً من أندرويد. وللإيقاف النهائي الكامل لأي تطبيق: افتح «إعدادات التطبيق» من بطاقته ثم اختر «إيقاف إجباري»."
              )
            }
          />
          <View style={styles.divider} />
          <ActionRow
            icon="arrow-undo-outline"
            title="إعادة تعيين المحاكاة"
            subtitle="إرجاع كل التطبيقات لحالتها الأولى (للمعاينة)"
            iconColor={UI.amber}
            chevron={false}
            onPress={() => void resetSimulation()}
          />
        </View>
      </View>

      {/* About */}
      <View style={styles.section}>
        <View style={styles.aboutCard}>
          <View style={styles.aboutBadge}>
            <Ionicons name="shield-checkmark" size={22} color="#052E16" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aboutTitle}>موقف تطبيقات الخلفية</Text>
            <Text style={styles.aboutText}>
              الإصدار 1.0.0 — زر واحد يوقف تطبيقات الخلفية ويحرّر الذاكرة والبطارية، وتبقى
              التطبيقات متوقفة حتى تفتحها بنفسك.
            </Text>
            <Pressable
              onPress={() => void Linking.openURL("https://github.com/Bilal00x").catch(() => {})}
              style={styles.linkBtn}
            >
              <Ionicons name="logo-github" size={15} color={UI.green} />
              <Text style={styles.linkText}>المشروع على GitHub</Text>
            </Pressable>
          </View>
        </View>
        <Text style={styles.footerNote}>
          كل أرقام الاستهلاك في المعاينة تقديرية لأغراض العرض، وتُقرأ فعلياً من جهازك في نسخة
          أندرويد المثبتة.
        </Text>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: UI.bg },
  content: { paddingHorizontal: 18, gap: 20 },
  title: { fontSize: 22, fontWeight: "800", color: UI.text },
  subtitle: { fontSize: 12.5, color: UI.muted, marginTop: 3 },
  section: { gap: 10 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 15.5, fontWeight: "800", color: UI.text },
  sectionHint: { fontSize: 12, color: UI.faint },
  sectionSub: { fontSize: 12.5, color: UI.muted, lineHeight: 18 },
  card: {
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  divider: { height: 1, backgroundColor: UI.cardBorder, marginHorizontal: 2 },
  emptyRow: { flexDirection: "row", gap: 10, paddingVertical: 14, alignItems: "flex-start" },
  emptyText: { flex: 1, fontSize: 12.5, color: UI.muted, lineHeight: 18 },
  exRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 11 },
  exName: { fontSize: 14.5, fontWeight: "800", color: UI.text },
  exSub: { fontSize: 11.5, color: UI.muted, marginTop: 2 },
  removeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(239,68,68,0.14)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
  },
  removeText: { fontSize: 12, fontWeight: "700", color: "#FCA5A5" },
  aboutCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: UI.card,
    borderWidth: 1,
    borderColor: UI.cardBorder,
    borderRadius: 20,
    padding: 16,
  },
  aboutBadge: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: UI.green,
    alignItems: "center",
    justifyContent: "center",
  },
  aboutTitle: { fontSize: 15, fontWeight: "800", color: UI.text },
  aboutText: { fontSize: 12.5, color: UI.muted, lineHeight: 18, marginTop: 4 },
  linkBtn: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  linkText: { fontSize: 13, fontWeight: "700", color: UI.green },
  footerNote: { fontSize: 11.5, color: UI.faint, lineHeight: 17, textAlign: "center" },
});
