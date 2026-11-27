import { colors } from "@/components/ui";
import { CATEGORIES } from "@/config";
import { useAuth } from "@/lib/auth";
import { Href, useRouter } from "expo-router";
import { Pressable, ScrollView, Text } from "react-native";

export default function CustomerHome() {
  const router = useRouter();
  const { user } = useAuth();
  return (
    <ScrollView contentContainerStyle={{ padding: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: "800" }}>Hi {user?.name}</Text>
      <Text style={{ color: colors.muted, marginBottom: 20 }}>What needs repairing?</Text>
      {CATEGORIES.map((c) => (
        <Pressable
          key={c.id}
          onPress={() => router.push({ pathname: "/new-request", params: { category: c.id } } as unknown as Href)}
          style={{ padding: 18, borderRadius: 12, backgroundColor: colors.soft, marginBottom: 12 }}
        >
          <Text style={{ fontSize: 17, fontWeight: "700" }}>{c.label}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>Get quotes from verified technicians</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}
