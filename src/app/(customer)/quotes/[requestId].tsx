import QuoteSummary from "@/components/QuoteSummary";
import { Button, Card, Chip, colors, ErrorText, Header, Screen, TAB_SPACE } from "@/components/ui";
import { SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Quote, RepairRequest } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Text, View } from "react-native";

function windowText(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return "Quote window closed";
  return `${Math.max(1, Math.floor(ms / 3600_000))}h left to choose`;
}

// Compact button used inside each quote card (two side by side, as in Figma).
function Mini({ title, onPress, kind }: { title: string; onPress: () => void; kind: "solid" | "outline" | "soft" }) {
  const solid = kind === "solid";
  const soft = kind === "soft";
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1, height: 42, borderRadius: 10, alignItems: "center", justifyContent: "center", flexDirection: "row",
        backgroundColor: solid ? colors.primary : soft ? colors.soft : colors.card,
        borderWidth: 1, borderColor: colors.primary,
      }}
    >
      {soft ? <Ionicons name="checkmark" size={15} color={colors.primaryDark} style={{ marginRight: 4 }} /> : null}
      <Text style={{ fontSize: 13, fontWeight: "600", color: solid ? "#fff" : soft ? colors.primaryDark : colors.primary }}>{title}</Text>
    </Pressable>
  );
}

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
  const mode = SERVICE_MODES.find((m) => m.id === request?.serviceMode)?.label;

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
          {/* Request header card */}
          <Card style={{ marginBottom: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontWeight: "700", fontSize: 15, color: colors.text }}>{request.brand} {request.model}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                  {request.area}{mode ? ` · ${mode}` : ""}
                </Text>
              </View>
              <View
                style={{
                  paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1,
                  borderColor: closed ? colors.danger : "#B9C6F2", backgroundColor: closed ? colors.dangerSoft : colors.soft,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "600", color: closed ? colors.danger : colors.primaryDark }}>
                  {request.status === "closed" && request.closedReason === "accepted" ? "A quote was accepted" : windowText(request.quoteDeadline)}
                </Text>
              </View>
            </View>
          </Card>

          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>
            Quotes are itemised so you can compare the work, not a referral.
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

          <View style={{ flexDirection: "row", marginBottom: 2 }}>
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
            return (
              <Pressable key={q.id} onPress={() => !closed && setSelected(q.id)} style={{ marginTop: 12 }}>
                <Card style={{ borderWidth: 1.5, borderColor: on ? colors.primary : "transparent" }}>
                  <QuoteSummary quote={q} />
                  <View style={{ flexDirection: "row", marginTop: 12 }}>
                    {!closed && (
                      <>
                        <Mini title={on ? "Selected" : "Choose quote"} kind={on ? "soft" : "solid"} onPress={() => setSelected(q.id)} />
                        <View style={{ width: 10 }} />
                      </>
                    )}
                    <Mini title="See full breakdown" kind="outline" onPress={() => open(q.id)} />
                  </View>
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
