import PillTabBar from "@/components/PillTabBar";
import { colors } from "@/components/ui";
import { Tabs } from "expo-router";

// Three visible tabs (Dashboard, Repairs, Profile) from the Figma. Every other file in this folder
// is a normal screen reached by navigation, hidden from the tab bar by PillTabBar.
export default function CustomerLayout() {
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...props as any} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen
        name="quotes/[requestId]"
        options={{ headerShown: true, title: "Compare quotes", headerShadowVisible: false, headerStyle: { backgroundColor: colors.bg } }}
      />
    </Tabs>
  );
}
