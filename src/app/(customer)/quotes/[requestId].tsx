import { Button, Chip, colors, ErrorText, money } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { Quote, RepairRequest } from "@/types";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Text, View } from "react-native";

function timeLeft(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return "Quote window closed";
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return `${h}h ${m}m left to choose`;
}

const gradeColor = { original: colors.ok, compatible: colors.primaryDark, used: colors.muted } as const;

export default function QuoteComparison() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const router = useRouter();
  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<"price" | "warranty">("price");
  const [accepting, setAccepting] = useState<string | null>(null);
  const [, tick] = useState(0);

  async function load() {
    setError(null);
    setQuotes(null);
    try {
      const [r, q] = await Promise.all([api.getRequest(requestId), api.getQuotes(requestId)]);
      setRequest(r);
      setQuotes(q);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load quotes");
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(() => tick((n) => n + 1), 60_000); // refresh the countdown
    return () => clearInterval(t);
  }, [requestId]);

  const sorted = useMemo(() => {
    if (!quotes) return [];
    return [...quotes].sort((a, b) => (sort === "price" ? a.total - b.total : b.warrantyDays - a.warrantyDays));
  }, [quotes, sort]);

  function accept(q: Quote) {
    Alert.alert(
      "Book this technician?",
      `${q.technician.name} · ${money(q.total)}\nThe other quotes will be closed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Book",
          onPress: async () => {
            setAccepting(q.id);
            try {
              await api.acceptQuote(q.id);
              Alert.alert("Booked", "Your technician has been told. Job tracking comes next.");
              router.replace("/requests" as Href);
            } catch (e) {
              Alert.alert("Couldn't book", e instanceof ApiError ? e.message : "Try again");
            } finally {
              setAccepting(null);
            }
          },
        },
      ]
    );
  }

  if (error) {
    return (
      <View style={{ padding: 20 }}>
        <ErrorText>{error}</ErrorText>
        <Button title="Try again" onPress={load} />
      </View>
    );
  }
  if (!quotes || !request) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;

  return (
    <FlatList
      data={sorted}
      keyExtractor={(q) => q.id}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <Text style={{ fontWeight: "800", fontSize: 18 }}>{request.brand} {request.model}</Text>
          <Text style={{ color: colors.primaryDark, fontWeight: "600", marginVertical: 4 }}>{timeLeft(request.quoteDeadline)}</Text>
          <View style={{ flexDirection: "row", marginTop: 8 }}>
            <Chip label="Lowest price" selected={sort === "price"} onPress={() => setSort("price")} />
            <Chip label="Longest warranty" selected={sort === "warranty"} onPress={() => setSort("warranty")} />
          </View>
        </View>
      }
      ListEmptyComponent={
        <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>
          No quotes yet. We'll alert you when one arrives.
        </Text>
      }
      renderItem={({ item: q }) => (
        <View style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 14, marginBottom: 14 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "800", fontSize: 16 }}>{q.technician.name}</Text>
            <Text style={{ fontWeight: "800", fontSize: 18, color: colors.primaryDark }}>{money(q.total)}</Text>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
            {q.technician.identityVerified ? "✓ Identity verified (ID and address checked, skill not assessed)" : "Not verified"}
            {" · "}
            {q.technician.completedJobs > 0 ? `${q.technician.completedJobs} jobs completed` : "New on RepairHub"}
          </Text>

          <View style={{ marginTop: 10 }}>
            <Row label="Diagnosis fee" value={money(q.diagnosisFee)} />
            <Row label="Labour" value={money(q.labour)} />
            {q.parts.map((p, i) => (
              <Row
                key={i}
                label={`${p.name} (${p.grade})`}
                labelColor={gradeColor[p.grade]}
                value={money(p.cost)}
              />
            ))}
          </View>

          <Text style={{ marginTop: 8, color: colors.muted }}>
            {q.durationDays} day{q.durationDays > 1 ? "s" : ""} · {q.warrantyDays}-day warranty
          </Text>
          <Button title="Book this technician" onPress={() => accept(q)} loading={accepting === q.id} />
        </View>
      )}
    />
  );
}

function Row({ label, value, labelColor }: { label: string; value: string; labelColor?: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 }}>
      <Text style={{ color: labelColor ?? colors.text }}>{label}</Text>
      <Text>{value}</Text>
    </View>
  );
}
