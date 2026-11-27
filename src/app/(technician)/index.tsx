import { Button, colors, ErrorText } from "@/components/ui";
import { CATEGORIES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { RepairRequest } from "@/types";
import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";

export default function IncomingRequests() {
  const router = useRouter();
  const [items, setItems] = useState<RepairRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await api.getIncomingRequests());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load requests");
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (error) return <View style={{ padding: 20 }}><ErrorText>{error}</ErrorText><Button title="Try again" onPress={load} /></View>;
  if (!items) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;

  return (
    <FlatList
      data={items}
      keyExtractor={(r) => r.id}
      contentContainerStyle={{ padding: 16 }}
      ListEmptyComponent={<Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>No requests yet. We'll alert you when one matches your category and area.</Text>}
      renderItem={({ item: r }) => (
        <Pressable
          onPress={() => router.push(`/quote-builder/${r.id}` as Href)}
          style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, marginBottom: 12 }}
        >
          <Text style={{ fontWeight: "800", fontSize: 16 }}>{r.brand} {r.model}</Text>
          <Text style={{ color: colors.muted }}>{CATEGORIES.find((c) => c.id === r.category)?.label}</Text>
          <Text style={{ marginTop: 6 }} numberOfLines={2}>{r.description}</Text>
          <Text style={{ color: colors.primaryDark, fontWeight: "600", marginTop: 8 }}>Tap to quote</Text>
        </Pressable>
      )}
    />
  );
}
