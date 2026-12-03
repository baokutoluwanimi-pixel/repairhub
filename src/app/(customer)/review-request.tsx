import { Button, Card, ErrorText, Header, Screen, TAB_SPACE, colors } from "@/components/ui";
import { CATEGORIES } from "@/config";
import { ApiError, api } from "@/lib/api";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Href, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, ScrollView, Text, View } from "react-native";
import { DRAFT_KEY, Draft } from "./new-request";

export default function ReviewRequest() {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(DRAFT_KEY)
      .then((raw) => raw && setDraft(JSON.parse(raw)))
      .catch(() => {});
  }, []);

  if (!draft) {
    return (
      <Screen>
        <Header title="Review request" />
        <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>No request to review.</Text>
      </Screen>
    );
  }

  async function submit() {
    if (!draft || !draft.category || !draft.serviceMode) return;
    setError(null);
    setLoading(true);
    try {
      const [brand, ...rest] = draft.device.trim().split(" ");
      const req = await api.createRequest({
        category: draft.category,
        brand,
        model: rest.join(" ") || brand,
        description: draft.description.trim(),
        serviceMode: draft.serviceMode,
        area: draft.area.trim(),
        photos: draft.photos,
      });
      await AsyncStorage.removeItem(DRAFT_KEY); // cleared only after success, so a failure keeps the draft
      router.replace(`/quotes/${req.id}` as Href);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't send your request. Your draft is saved, try again.");
    } finally {
      setLoading(false);
    }
  }

  const categoryLabel = CATEGORIES.find((c) => c.id === draft.category)?.label;

  return (
    <Screen>
      <Header title="Review request" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 10 }}>Check your details</Text>
        <Card style={{ flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderColor: colors.primary, marginBottom: 20 }}>
          <Ionicons name="phone-portrait-outline" size={20} color={colors.primary} style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "600", color: colors.text }}>{draft.device}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>{categoryLabel}</Text>
          </View>
          <Ionicons name="checkmark" size={20} color={colors.primary} />
        </Card>

        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>The Problem</Text>
        <Card style={{ marginBottom: 20 }}>
          <Text style={{ color: colors.text }}>{draft.description}</Text>
        </Card>

        {draft.photos.length > 0 && (
          <>
            <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Photos</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
              {draft.photos.map((uri) => (
                <Image key={uri} source={{ uri }} style={{ width: 100, height: 100, borderRadius: 12, marginRight: 8, marginBottom: 8 }} />
              ))}
            </View>
          </>
        )}

        <Text style={{ fontWeight: "600", color: colors.text }}>Service Mode</Text>
        <Text style={{ color: colors.muted, marginBottom: 14 }}>
          {draft.serviceMode === "drop_off" ? "Workshop drop off" : "Technician visits me"}
        </Text>
        <Text style={{ fontWeight: "600", color: colors.text }}>Area</Text>
        <Text style={{ color: colors.muted, marginBottom: 20 }}>{draft.area}</Text>

        <ErrorText>{error}</ErrorText>
        <Button title="Continue to Quotes" onPress={submit} loading={loading} />
        <Button title="Edit request" variant="outline" onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
}
