import { colors } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import type { ColorValue } from "react-native";

const icon =
  (name: keyof typeof Ionicons.glyphMap) =>
  ({ color, size }: { color: ColorValue; size: number }) =>
    <Ionicons name={name} size={size} color={color as string} />;

export default function CustomerLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.primaryDark, headerTitleStyle: { fontWeight: "700" } }}>
      <Tabs.Screen name="index" options={{ title: "Home", tabBarIcon: icon("home-outline") }} />
      <Tabs.Screen name="requests" options={{ title: "Requests", tabBarIcon: icon("list-outline") }} />
      <Tabs.Screen name="history" options={{ title: "History", tabBarIcon: icon("shield-checkmark-outline") }} />
      <Tabs.Screen name="notifications" options={{ title: "Alerts", tabBarIcon: icon("notifications-outline") }} />
      <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: icon("person-outline") }} />
      {/* Screens reached by navigation, hidden from the tab bar */}
      <Tabs.Screen name="new-request" options={{ href: null, title: "New repair request" }} />
      <Tabs.Screen name="quotes/[requestId]" options={{ href: null, title: "Compare quotes" }} />
    </Tabs>
  );
}