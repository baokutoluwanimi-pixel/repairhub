import PillTabBar from "@/components/PillTabBar";
import { colors } from "@/components/ui";
import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <PillTabBar {...(props as any)} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="repairs" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}