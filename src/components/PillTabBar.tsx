import { colors } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
// Local type: the react-navigation package is not installed directly, so we describe only what we use.
type BottomTabBarProps = {
  state: { index: number; routes: { key: string; name: string }[] };
  navigation: any;
};

type Cfg = { label: string; icon: keyof typeof Ionicons.glyphMap };

// Only these routes get a button. Every other route in the folder stays reachable by navigation but hidden here.
const TABS: Record<string, Cfg> = {
  index: { label: "Dashboard", icon: "home-outline" },
  repairs: { label: "Repairs", icon: "construct-outline" },
  profile: { label: "Profile", icon: "person-outline" },
};

export default function PillTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index].name;
  // Screens inside the repair flow (new request, quotes, job...) keep "Repairs" highlighted.
  const active = TABS[current] ? current : current === "notifications" ? "index" : "repairs";

  return (
    <View style={[s.wrap, { bottom: Math.max(insets.bottom, 12) }]}>
      {state.routes.map((route) => {
        const cfg = TABS[route.name];
        if (!cfg) return null;
        const focused = active === route.name;
        return (
          <Pressable
            key={route.key}
            onPress={() =>
              router.navigate(
                (route.name === "index" ? "/(customer)" : `/(customer)/${route.name}`) as any)}
           
            style={[s.item, focused && s.itemOn]}
          >
            <Ionicons name={cfg.icon} size={20} color={focused ? "#fff" : colors.text} />
            {focused ? <Text style={s.label}>{cfg.label}</Text> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    position: "absolute", alignSelf: "center", flexDirection: "row", alignItems: "center",
    backgroundColor: colors.card, borderRadius: 32, paddingHorizontal: 10, paddingVertical: 8,
    shadowColor: "#1B2A6B", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8,
  },
  item: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, height: 44, borderRadius: 22, marginHorizontal: 2 },
  itemOn: { backgroundColor: colors.primary },
  label: { color: "#fff", fontWeight: "600", fontSize: 13, marginLeft: 8 },
});
