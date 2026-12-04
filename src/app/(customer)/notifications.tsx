import { Button, Card, colors, ErrorText, Header, Screen, TAB_SPACE, timeAgo } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { AppNotification } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

const ROUTE = {
  quotes: (id: string) => `/quotes/${id}`,
  progress: (id: string) => `/progress/${id}`,
  record: (id: string) => `/record/${id}`,
} as const;

export default function Notifications() {
  const router = useRouter();
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await api.getNotifications());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load your notifications");
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function open(n: AppNotification) {
    if (!n.read) {
      setItems((list) => list?.map((x) => (x.id === n.id ? { ...x, read: true } : x)) ?? null);
      api.markNotificationRead(n.id).catch(() => {});
    }
    if (n.target) router.push(ROUTE[n.target.screen](n.target.id) as Href);
  }

  return (
    <Screen>
      <Header title="Notifications" />
      {error ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !items ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : items.length === 0 ? (
        <Text style={{ color: colors.muted, textAlign: "center", marginTop: 60, paddingHorizontal: 30 }}>
          Quotes, price changes and repair updates will appear here.
        </Text>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
          {items.map((n) => (
            <Pressable key={n.id} onPress={() => open(n)} style={{ marginBottom: 12 }}>
              <Card style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={{ width: 10, marginRight: 10, alignItems: "center" }}>
                  {!n.read && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: n.read ? "500" : "700", color: colors.text }}>{n.title}</Text>
                  <Text style={{ color: colors.muted, marginTop: 2 }}>{n.body}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>{timeAgo(n.at)}</Text>
                </View>
                {n.target ? <Ionicons name="chevron-forward" size={18} color={colors.primary} /> : null}
              </Card>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}
