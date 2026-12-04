import { colors } from "@/components/ui";
import { Stack } from "expo-router";

export default function CustomerLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}