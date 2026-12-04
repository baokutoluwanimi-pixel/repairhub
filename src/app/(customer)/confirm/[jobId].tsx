import { Button, Card, colors, ErrorText, Field, Header, money, PriceRow, RadioCard, Screen, TAB_SPACE } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { Job, PaymentMethod } from "@/types";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, Text, View } from "react-native";

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "transfer", label: "Bank transfer" },
];

export default function ConfirmRepair() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [busy, setBusy] = useState<"confirm" | "back" | null>(null);
  const [backOpen, setBackOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setJob(await api.getJob(jobId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load this repair");
    }
  }, [jobId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  function confirm() {
    if (!job) return;
    if (!method) return setFormError("Choose how you paid the technician.");
    setFormError(null);
    Alert.alert(
      "Confirm this repair?",
      "You're saying the repair is done and you've paid. Your warranty starts today.",
      [
        { text: "Not yet", style: "cancel" },
        {
          text: "Confirm",
          onPress: async () => {
            setBusy("confirm");
            try {
              await api.confirmJob(job.id, method);
              router.replace(`/record/${job.id}` as Href);
            } catch (e) {
              setFormError(e instanceof ApiError ? e.message : "Couldn't confirm. Try again.");
            } finally {
              setBusy(null);
            }
          },
        },
      ]
    );
  }

  async function sendBack() {
    if (!job) return;
    if (reason.trim().length < 10) return setFormError("Tell the technician what still needs fixing (at least 10 characters).");
    setFormError(null);
    setBusy("back");
    try {
      await api.sendBackJob(job.id, reason.trim());
      router.replace(`/progress/${job.id}` as Href);
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : "Couldn't send it back. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const readyNote = job?.events.find((e) => e.state === "ready")?.note;

  return (
    <Screen>
      <Header title="Confirm repair" />
      {error ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !job ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : job.state !== "ready" ? (
        <View style={{ padding: 20 }}>
          <Text style={{ color: colors.muted, textAlign: "center", marginBottom: 16 }}>This repair isn't waiting for your confirmation.</Text>
          <Button title="Back to progress" onPress={() => router.replace(`/progress/${job.id}` as Href)} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }} keyboardShouldPersistTaps="handled">
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontWeight: "800", fontSize: 18, color: colors.text }}>{job.device}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>{job.quote.technician.name} says your repair is ready.</Text>
            {readyNote ? <Text style={{ color: colors.text, marginTop: 10 }}>{readyNote}</Text> : null}
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Amount</Text>
          <Card style={{ marginBottom: 16 }}>
            <PriceRow label="Total to pay the technician" value={money(job.finalTotal ?? job.quote.total)} bold />
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 4 }}>How did you pay?</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>
            RepairHub doesn't take payments. This only records how you paid the technician.
          </Text>
          {METHODS.map((m) => (
            <RadioCard key={m.id} label={m.label} selected={method === m.id} onPress={() => setMethod(m.id)} />
          ))}

          <ErrorText>{formError}</ErrorText>
          <View style={{ marginTop: 8 }}>
            <Button title="Confirm repair and record payment" onPress={confirm} loading={busy === "confirm"} disabled={busy === "back"} />
          </View>

          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />

          {job.sentBack ? (
            <Text style={{ color: colors.muted, textAlign: "center", fontSize: 13 }}>
              You've already sent this repair back once, so it can't be sent back again.
            </Text>
          ) : !backOpen ? (
            <Button title="Something isn't right? Send back" variant="outline" onPress={() => setBackOpen(true)} />
          ) : (
            <>
              <Field
                label="What still needs fixing?"
                placeholder="Describe the problem for the technician"
                multiline
                value={reason}
                onChangeText={setReason}
              />
              <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>You can only send a repair back once.</Text>
              <Button title="Send back to technician" variant="outline" onPress={sendBack} loading={busy === "back"} disabled={busy === "confirm"} />
            </>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
