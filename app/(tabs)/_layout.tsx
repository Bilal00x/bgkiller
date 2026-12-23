import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HapticTab } from "@/components/haptic-tab";
import { UI } from "@/components/bg-ui";

function TabIcon({
  name,
  nameOutline,
  color,
  focused,
  label,
}: {
  name: keyof typeof Ionicons.glyphMap;
  nameOutline: keyof typeof Ionicons.glyphMap;
  color: string;
  focused: boolean;
  label: string;
}) {
  return (
    <View style={styles.tabItem}>
      <View style={[styles.tabPill, focused && styles.tabPillActive]}>
        <Ionicons name={focused ? name : nameOutline} size={21} color={color} />
      </View>
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>{label}</Text>
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Platform.OS === "web" ? 10 : Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: UI.green,
        tabBarInactiveTintColor: UI.muted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: {
          paddingTop: 6,
          paddingBottom: bottomPadding,
          height: 64 + bottomPadding,
          backgroundColor: "#0F172A",
          borderTopColor: "#26365A",
          borderTopWidth: 1,
        },
        tabBarShowLabel: false,
        }}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: "الرئيسية",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="power" nameOutline="power-outline" color={String(color)} focused={focused} label="الرئيسية" />
          ),
        }}
      />
      <Tabs.Screen
        name="apps"
        options={{
          title: "التطبيقات",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="apps" nameOutline="apps-outline" color={String(color)} focused={focused} label="التطبيقات" />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "الإعدادات",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              name="settings"
              nameOutline="settings-outline"
              color={String(color)}
              focused={focused}
              label="الإعدادات"
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: { alignItems: "center", gap: 2 },
  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
    alignItems: "center",
  },
  tabPillActive: { backgroundColor: "rgba(34,197,94,0.16)" },
  tabLabel: { fontSize: 11, fontWeight: "600", color: UI.muted },
  tabLabelActive: { color: UI.green, fontWeight: "800" },
});
