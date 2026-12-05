import { Button, Card, colors, ErrorText, Header, money, Pill, PriceRow, Screen, TAB_SPACE, VerifiedPill } from "@/components/ui";
import { SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Quote, RepairRequest } from "@/types";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";

const GRADE_LABEL = { original: "Original", compatible: "Compatible", used: "Used" } as const;

export default function QuoteDetails() {
  const { quoteId } = useLocalSearchParams<{ quoteId: string }>();
  const router = useRouter();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [request, setRequest] = useState<RepairRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function load() {
    setError(null);
    setQuote(null);
    try {
      const q = await api.getQuote(quoteId);
      setQuote(q);
      setRequest(await api.getRequest(q.requestId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load this quote");
    }
  }

  useEffect(() => {
    load();
  }, [quoteId]);

  function send() {
    if (!quote) return;
    Alert.alert(
      "Send repair request?",
      `${quote.technician.name} · ${money(quote.total)}\nThe other quotes will be closed.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            setSending(true);
            try {
              const { jobId } = await api.acceptQuote(quote.id);
              router.replace({ pathname: "/request-sent", params: { jobId } } as unknown as Href);
            } catch (e) {
              Alert.alert("Couldn't send", e instanceof ApiError ? e.message : "Try again");
            } finally {
              setSending(false);
            }
          },
        },
      ]
    );
  }

  const mode = SERVICE_MODES.find((m) => m.id === request?.serviceMode)?.label;
  // Quotes can only be accepted while the request's 48-hour window is open.
  const closed = !!request && (request.status === "closed" || new Date(request.quoteDeadline).getTime() <= Date.now());

  return (
    <Screen>
      <Header title="Quote details" />
      {error ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !quote ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
          <Card style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                <Text style={{ color: colors.primaryDark, fontWeight: "700", fontSize: 16 }}>{quote.technician.name.charAt(0)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: "700", fontSize: 17, color: colors.text, marginBottom: 4 }}>{quote.technician.name}</Text>
                <VerifiedPill verified={quote.technician.identityVerified} />
              </View>
            </View>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 12 }}>
              {quote.technician.identityVerified ? "ID and address checked. Repair skill is not assessed by RepairHub. " : ""}
              {quote.technician.completedJobs > 0 ? `${quote.technician.completedJobs} jobs completed.` : "New on RepairHub."}
            </Text>
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Price breakdown</Text>
          <Card style={{ marginBottom: 16 }}>
            <PriceRow label="Diagnosis fee" value={money(quote.diagnosisFee)} />
            <PriceRow label="Labour" value={money(quote.labour)} />
            {quote.parts.map((p, i) => (
              <PriceRow key={i} label={p.name} note={`${GRADE_LABEL[p.grade]} part`} value={money(p.cost)} />
            ))}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
            <PriceRow label="Total" value={money(quote.total)} bold />
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Repair terms</Text>
          <Card style={{ marginBottom: 16 }}>
            <PriceRow label="Duration" value={`${quote.durationDays} day${quote.durationDays > 1 ? "s" : ""}`} />
            <PriceRow label="Warranty" value={`${quote.warrantyDays} days`} />
            {mode ? <PriceRow label="Service mode" value={mode} /> : null}
            {request ? <PriceRow label="Area" value={request.area} /> : null}
          </Card>

          <View style={{ marginBottom: 16 }}>
            <Pill label="Fixed price" tone="info" />
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
              This total is fixed. If the technician finds extra work, you will be asked to approve it before anything changes.
            </Text>
          </View>

          {closed && (
            <Text style={{ color: colors.danger, textAlign: "center", marginBottom: 8 }}>
              This request is closed, so this quote can no longer be accepted.
            </Text>
          )}
          <Button title="Send repair request" onPress={send} loading={sending} disabled={closed} />
          <Button title="Back to quotes" variant="outline" onPress={() => router.back()} />
        </ScrollView>
      )}
    </Screen>
  );
}
