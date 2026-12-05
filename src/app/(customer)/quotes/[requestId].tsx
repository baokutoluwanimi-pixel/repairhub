import { Button, Card, Chip, colors, ErrorText, Header, money, Pill, Screen, TAB_SPACE, VerifiedPill } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { Quote, RepairRequest } from "@/types";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";

function timeLeft(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return "Quote window closed";
  const h = Math.floor(ms / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return `${h}h ${m}m left to choose`;
}

const GRADE = {
  original: { label: "Original part", tone: "ok" },
  compatible: { label: "Compatible part", tone: "info" },
  used: { label: "Used part", tone: "muted" },
} as const;

export default function QuoteComparison() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const router = useRouter();
  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<"price" | "warranty">("price");
  const [selected, setSelected] = useState<string | null>(null);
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

  const open = (id: string) => router.push(`/quote-details/${id}` as Href);

  // A quote can only be accepted while the 48-hour window is open. After that the request is closed.
  const closed = !!request && (request.status === "closed" || new Date(request.quoteDeadline).getTime() <= Date.now());

  function confirmEnd(kind: "reject" | "cancel") {
    const reject = kind === "reject";
    Alert.alert(
      reject ? "None of these suit you?" : "Cancel this request?",
      reject
        ? "This closes the request and the quotes. You can start a new request for the same item."
        : "Technicians will stop quoting. You can start a new request any time.",
      [
        { text: "Go back", style: "cancel" },
        {
          text: reject ? "Close request" : "Cancel request",
          style: "destructive",
          onPress: async () => {
            try {
              if (reject) await api.rejectAllQuotes(requestId);
              else await api.cancelRequest(requestId);
              router.replace("/repairs" as Href);
            } catch (e) {
              Alert.alert("Couldn't do that", e instanceof ApiError ? e.message : "Try again");
            }
          },
        },
      ]
    );
  }

  return (
    <Screen>
      <Header title="Compare quotes" />
      {error ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !quotes || !request ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
          <Text style={{ fontWeight: "800", fontSize: 20, color: colors.text }}>{request.brand} {request.model}</Text>
          <Text style={{ color: closed ? colors.danger : colors.primaryDark, fontWeight: "600", marginTop: 4, marginBottom: 14 }}>
            {request.status === "closed" && request.closedReason === "accepted" ? "A quote was accepted" : timeLeft(request.quoteDeadline)}
          </Text>

          {closed && (
            <Card style={{ marginBottom: 12, borderWidth: 1.5, borderColor: colors.warn }}>
              <Text style={{ fontWeight: "700", color: colors.text }}>This request is closed</Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>
                Quotes can only be accepted while the 48-hour window is open. You can start a new request, or try a wider service area.
              </Text>
              <Button title="Start a new request" onPress={() => router.replace("/new-request" as Href)} />
            </Card>
          )}

          <View style={{ flexDirection: "row", marginBottom: 6 }}>
            <Chip label="Lowest price" selected={sort === "price"} onPress={() => setSort("price")} />
            <Chip label="Longest warranty" selected={sort === "warranty"} onPress={() => setSort("warranty")} />
          </View>

          {sorted.length === 0 && !closed && (
            <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>
              No quotes yet. Matching technicians have been told, and we'll alert you when a quote arrives.
            </Text>
          )}
          {sorted.length === 0 && closed && (
            <Text style={{ color: colors.muted, textAlign: "center", marginTop: 20 }}>No quotes arrived in time.</Text>
          )}

          {sorted.map((q) => {
            const on = selected === q.id;
            const grade = GRADE[q.parts[0]?.grade ?? "used"];
            return (
              <Pressable key={q.id} onPress={() => !closed && setSelected(q.id)} style={{ marginTop: 12 }}>
                <Card style={{ borderWidth: 1.5, borderColor: on ? colors.primary : "transparent", backgroundColor: on ? "#F4F7FF" : colors.card }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                      <Text style={{ color: colors.primaryDark, fontWeight: "700" }}>{q.technician.name.charAt(0)}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginBottom: 4 }}>{q.technician.name}</Text>
                      <VerifiedPill verified={q.technician.identityVerified} />
                    </View>
                    <Text style={{ fontWeight: "800", fontSize: 20, color: colors.primaryDark }}>{money(q.total)}</Text>
                  </View>

                  <Text style={{ color: colors.muted, fontSize: 13, marginTop: 12 }}>
                    {q.technician.completedJobs > 0 ? `${q.technician.completedJobs} jobs completed` : "New on RepairHub"}
                    {" · "}{q.durationDays} day{q.durationDays > 1 ? "s" : ""} · {q.warrantyDays}-day warranty
                  </Text>
                  <View style={{ marginTop: 10, flexDirection: "row" }}>
                    <Pill label={grade.label} tone={grade.tone} />
                  </View>

                  {!closed && (
                    <Button
                      title={on ? "Selected" : "Choose quote"}
                      variant={on ? "primary" : "outline"}
                      onPress={() => setSelected(q.id)}
                    />
                  )}
                  <Pressable onPress={() => open(q.id)} hitSlop={8} style={{ alignItems: "center", paddingVertical: 6 }}>
                    <Text style={{ color: colors.primaryDark, fontWeight: "600" }}>See full breakdown</Text>
                  </Pressable>
                </Card>
              </Pressable>
            );
          })}

          {sorted.length > 0 && !closed && (
            <View style={{ marginTop: 16 }}>
              <Button title="Continue with selected quote" disabled={!selected} onPress={() => selected && open(selected)} />
              {!selected && <Text style={{ color: colors.muted, textAlign: "center", fontSize: 12 }}>Choose a quote to continue</Text>}
              <Text onPress={() => confirmEnd("reject")} style={{ color: colors.danger, fontWeight: "600", textAlign: "center", paddingVertical: 12 }}>
                None of these suit me
              </Text>
            </View>
          )}
          {!closed && (
            <Text onPress={() => confirmEnd("cancel")} style={{ color: colors.muted, textAlign: "center", paddingVertical: 8, fontSize: 13 }}>
              Cancel this request
            </Text>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
