import PhotoPicker from "@/components/PhotoPicker";
import { Button, Card, colors, ErrorText, Field, Header, money, PriceRow, RadioCard, Screen, TAB_SPACE } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { Job, PaymentMethod } from "@/types";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, ScrollView, Text, View } from "react-native";

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "transfer", label: "Bank transfer" },
];
const GRADE_LABEL = { original: "Original", compatible: "Compatible", used: "Used" } as const;

export default function ConfirmRepair() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [busy, setBusy] = useState<"confirm" | "back" | null>(null);
  const [backOpen, setBackOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [payError, setPayError] = useState<string | null>(null);
  const [backError, setBackError] = useState<string | null>(null);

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
    if (!method) return setPayError("Choose how you paid the technician.");
    setPayError(null);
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
              setPayError(e instanceof ApiError ? e.message : "Couldn't confirm. Try again.");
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
    if (reason.trim().length < 10) return setBackError("Tell the technician what still needs fixing (at least 10 characters).");
    if (photos.length < 1) return setBackError("Add at least one photo showing the problem.");
    setBackError(null);
    setBusy("back");
    try {
      await api.sendBackJob(job.id, reason.trim(), photos);
      router.replace(`/progress/${job.id}` as Href);
    } catch (e) {
      setBackError(e instanceof ApiError ? e.message : "Couldn't send it back. Try again.");
    } finally {
      setBusy(null);
    }
  }

  const readyNote = job?.events.find((e) => e.state === "ready")?.note;
  const parts = job ? job.partsUsed ?? job.quote.parts : [];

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
            {job.readyPhotos && job.readyPhotos.length > 0 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12 }}>
                {job.readyPhotos.map((uri) => (
                  <Image key={uri} source={{ uri }} style={{ width: 84, height: 84, borderRadius: 12, marginRight: 8, marginBottom: 8 }} />
                ))}
              </View>
            )}
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>What was fitted</Text>
          <Card style={{ marginBottom: 16 }}>
            {parts.map((p, i) => (
              <PriceRow key={i} label={p.name} note={`${GRADE_LABEL[p.grade]} part`} value={money(p.cost)} />
            ))}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
            <PriceRow label="Warranty" value={`${job.quote.warrantyDays} days`} />
            <PriceRow label="Total to pay the technician" value={money(job.finalTotal ?? job.quote.total)} bold />
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 4 }}>How did you pay?</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 10 }}>
            RepairHub doesn't take payments. This only records how you paid the technician.
          </Text>
          {METHODS.map((m) => (
            <RadioCard key={m.id} label={m.label} selected={method === m.id} onPress={() => setMethod(m.id)} />
          ))}

          <ErrorText>{payError}</ErrorText>
          <View style={{ marginTop: 8 }}>
            <Button title="Confirm repair and record payment" onPress={confirm} loading={busy === "confirm"} disabled={busy === "back"} />
          </View>

          <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 14 }} />

          {job.sentBack ? (
            <Text style={{ color: colors.muted, textAlign: "center", fontSize: 13 }}>
              You've already sent this repair back once. If it still isn't fixed, confirm it, then raise a warranty claim from the repair record.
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
              <PhotoPicker photos={photos} onChange={setPhotos} required />
              <Text style={{ color: colors.muted, fontSize: 12, marginVertical: 8 }}>You can only send a repair back once.</Text>
              <ErrorText>{backError}</ErrorText>
              <Button title="Send back to technician" variant="outline" onPress={sendBack} loading={busy === "back"} disabled={busy === "confirm"} />
            </>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
