import { Card, Screen, TAB_SPACE, colors } from "@/components/ui";
import { CATEGORIES } from "@/config";
import { useAuth } from "@/lib/auth";
import { Ionicons } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";

const ICONS = {
  phones_tablets: "phone-portrait-outline",
  laptops_computers: "laptop-outline",
  home_appliances: "tv-outline",
} as const;

export default function CustomerHome() {
  const router = useRouter();
  const { user } = useAuth();
  const first = user?.name?.split(" ")[0] ?? "";

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginRight: 8 }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>R</Text>
            </View>
            <Text style={{ fontSize: 17, fontWeight: "600", color: colors.text }}>RepairHub</Text>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Pressable
              onPress={() => router.push("/notifications" as Href)}
              style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", marginRight: 10 }}
            >
              <Ionicons name="notifications-outline" size={19} color={colors.text} />
            </Pressable>
            <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: "#C27A0A", alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: "#fff", fontWeight: "700" }}>{first.charAt(0).toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <Text style={{ fontSize: 26, fontWeight: "800", color: colors.text, marginTop: 28 }}>Hello, {first}. 👋</Text>
        <Text style={{ color: colors.muted, marginTop: 4, marginBottom: 24 }}>Get your repair sorted without the guesswork.</Text>

        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 12 }}>Device Categories</Text>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 28 }}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => router.push({ pathname: "/new-request", params: { category: c.id } } as unknown as Href)}
              style={{ width: "31%", alignItems: "center" }}
            >
              <View style={{ width: "100%", aspectRatio: 1, backgroundColor: colors.card, borderRadius: 14, alignItems: "center", justifyContent: "center", marginBottom: 8 }}>
                <Ionicons name={ICONS[c.id]} size={26} color={colors.text} />
              </View>
              <Text style={{ fontSize: 12, color: colors.text, textAlign: "center" }}>{c.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 12 }}>Your repairs</Text>
        <Pressable onPress={() => router.push("/repairs" as Href)}>
          <Card style={{ flexDirection: "row", alignItems: "center" }}>
            <Ionicons name="phone-portrait-outline" size={20} color={colors.primary} style={{ marginRight: 14 }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: "600", color: colors.text }}>Repair requests</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Your existing requests and their current repair statuses.</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.primary} />
          </Card>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
