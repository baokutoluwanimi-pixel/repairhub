import { colors } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

const icon =
  (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: ColorValue; size: number }) =>
    <Ionicons name={name} size={size} color={color as string} />;

export default function TechnicianLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primaryDark, headerTitleStyle: { fontWeight: "700" } }}>
      <Tabs.Screen name="index" options={{ title: "Requests", tabBarIcon: icon("file-tray-outline") }} />
      <Tabs.Screen name="jobs" options={{ title: "Jobs", tabBarIcon: icon("construct-outline") }} />
      <Tabs.Screen name="notifications" options={{ title: "Alerts", tabBarIcon: icon("notifications-outline") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: icon("person-outline") }} />
      <Tabs.Screen name="quote-builder/[requestId]" options={{ href: null, title: "Send a quote" }} />
    </Tabs>
  );
}