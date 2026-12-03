import { Card, Chip, Screen, TAB_SPACE, colors } from "@/components/ui";
import { CATEGORIES } from "@/config";
import { mockRequest } from "@/mockData";
import { Href, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

// Temporary: shows the one mock request so you can reach the quote comparison.
// Replace with a real list (api.getMyRequests) when the endpoint exists.
export default function Repairs() {
  const router = useRouter();
  const [tab, setTab] = useState<"active" | "history">("active");

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text, marginBottom: 16 }}>Repairs</Text>
        <View style={{ flexDirection: "row" }}>
          <Chip label="Active" selected={tab === "active"} onPress={() => setTab("active")} />
          <Chip label="History" selected={tab === "history"} onPress={() => setTab("history")} />
        </View>

        {tab === "active" ? (
          <Pressable onPress={() => router.push(`/quotes/${mockRequest.id}` as Href)}>
            <Card>
              <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text }}>{mockRequest.brand} {mockRequest.model}</Text>
              <Text style={{ color: colors.muted, marginTop: 2 }}>{CATEGORIES.find((c) => c.id === mockRequest.category)?.label} · {mockRequest.area}</Text>
              <Text style={{ color: colors.text, marginTop: 8 }} numberOfLines={2}>{mockRequest.description}</Text>
              <Text style={{ color: colors.primaryDark, marginTop: 10, fontWeight: "600" }}>{mockRequest.quoteCount} quotes · tap to compare</Text>
            </Card>
          </Pressable>
        ) : (
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>
            Completed repairs, parts used and warranty end dates will appear here.
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}
