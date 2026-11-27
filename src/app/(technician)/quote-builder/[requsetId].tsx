import { Button, Chip, colors, ErrorText, Field, money } from "@/components/ui";
import { LIMITS, PART_GRADES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { PartGrade } from "@/types";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, ScrollView, Text, View } from "react-native";

type PartRow = { name: string; grade: PartGrade; cost: string };
const num = (s: string) => Number(s.replace(/[^0-9]/g, "")) || 0;

export default function QuoteBuilder() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const router = useRouter();
  const [diagnosisFee, setDiagnosisFee] = useState("");
  const [labour, setLabour] = useState("");
  const [parts, setParts] = useState<PartRow[]>([{ name: "", grade: "original", cost: "" }]);
  const [durationDays, setDurationDays] = useState("1");
  const [warrantyDays, setWarrantyDays] = useState(String(LIMITS.minWarrantyDays));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // The total is always calculated from the lines, never typed.
  const total = useMemo(
    () => num(diagnosisFee) + num(labour) + parts.reduce((sum, p) => sum + num(p.cost), 0),
    [diagnosisFee, labour, parts]
  );

  const updatePart = (i: number, patch: Partial<PartRow>) =>
    setParts((ps) => ps.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  async function submit() {
    const e: Record<string, string> = {};
    if (num(labour) <= 0) e.labour = "Enter your labour cost";
    if (parts.some((p) => (p.name.trim() || p.cost) && !(p.name.trim() && num(p.cost) > 0)))
      e.parts = "Each part needs a name and a cost";
    if (num(durationDays) < 1) e.durationDays = "Enter the estimated days";
    if (num(warrantyDays) < LIMITS.minWarrantyDays) e.warrantyDays = `Minimum warranty is ${LIMITS.minWarrantyDays} days`;
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitError(null);
    setLoading(true);
    try {
      await api.submitQuote(requestId, {
        diagnosisFee: num(diagnosisFee),
        labour: num(labour),
        parts: parts.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), grade: p.grade, cost: num(p.cost) })),
        durationDays: num(durationDays),
        warrantyDays: num(warrantyDays),
      });
      Alert.alert("Quote sent", "The customer will be told. You'll get an alert if they book you.");
      router.replace("/" as Href);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
      <Field label="Diagnosis fee (₦)" value={diagnosisFee} onChangeText={setDiagnosisFee} keyboardType="number-pad" placeholder="0 if free" />
      <Field label="Labour (₦)" value={labour} onChangeText={setLabour} keyboardType="number-pad" error={errors.labour} />

      <Text style={{ fontWeight: "700", fontSize: 16, marginBottom: 8 }}>Parts</Text>
      {parts.map((p, i) => (
        <View key={i} style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, marginBottom: 10 }}>
          <Field label="Part name" value={p.name} onChangeText={(v) => updatePart(i, { name: v })} placeholder="e.g. Screen assembly" />
          <Field label="Cost (₦)" value={p.cost} onChangeText={(v) => updatePart(i, { cost: v })} keyboardType="number-pad" />
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {PART_GRADES.map((g) => (
              <Chip key={g} label={g} selected={p.grade === g} onPress={() => updatePart(i, { grade: g })} />
            ))}
          </View>
          {parts.length > 1 && (
            <Button title="Remove part" variant="outline" onPress={() => setParts((ps) => ps.filter((_, idx) => idx !== i))} />
          )}
        </View>
      ))}
      <ErrorText>{errors.parts}</ErrorText>
      <Button title="+ Add another part" variant="outline" onPress={() => setParts((ps) => [...ps, { name: "", grade: "original", cost: "" }])} />

      <View style={{ height: 12 }} />
      <Field label="Estimated duration (days)" value={durationDays} onChangeText={setDurationDays} keyboardType="number-pad" error={errors.durationDays} />
      <Field label={`Warranty (days, minimum ${LIMITS.minWarrantyDays})`} value={warrantyDays} onChangeText={setWarrantyDays} keyboardType="number-pad" error={errors.warrantyDays} />

      <View style={{ backgroundColor: colors.soft, borderRadius: 12, padding: 16, marginVertical: 12 }}>
        <Text style={{ color: colors.muted }}>Total (calculated)</Text>
        <Text style={{ fontSize: 26, fontWeight: "800", color: colors.primaryDark }}>{money(total)}</Text>
      </View>

      <ErrorText>{submitError}</ErrorText>
      <Button title="Send quote" onPress={submit} loading={loading} />
    </ScrollView>
  );
}
