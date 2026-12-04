import { Button, Card, colors, daysLeft, ErrorText, fmtDate, Header, money, Pill, PriceRow, Screen, TAB_SPACE } from "@/components/ui";
import { SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Job } from "@/types";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

const GRADE_LABEL = { original: "Original", compatible: "Compatible", used: "Used" } as const;

export default function RepairRecord() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setJob(await api.getJob(jobId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load this record");
    }
  }, [jobId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const left = job?.warrantyEndsAt ? daysLeft(job.warrantyEndsAt) : 0;
  const underWarranty = left > 0;
  const total = job ? job.finalTotal ?? job.quote.total : 0;
  const extra = job ? total - job.quote.total : 0;
  const mode = SERVICE_MODES.find((m) => m.id === job?.serviceMode)?.label;
  const notes = job?.events.filter((e) => e.note) ?? [];

  return (
    <Screen>
      <Header title="Repair record" />
      {error ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !job ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontWeight: "800", fontSize: 18, color: colors.text }}>{job.device}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>Repaired by {job.quote.technician.name}</Text>
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>
              {mode}{job.completedAt ? ` · Completed ${fmtDate(job.completedAt)}` : ""}
            </Text>
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>What you paid for</Text>
          <Card style={{ marginBottom: 16 }}>
            <PriceRow label="Diagnosis fee" value={money(job.quote.diagnosisFee)} />
            <PriceRow label="Labour" value={money(job.quote.labour)} />
            {job.quote.parts.map((p, i) => (
              <PriceRow key={i} label={p.name} note={`${GRADE_LABEL[p.grade]} part`} value={money(p.cost)} />
            ))}
            {extra > 0 && <PriceRow label="Approved extra work" value={money(extra)} />}
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
            <PriceRow label="Total" value={money(total)} bold />
          </Card>

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Warranty</Text>
          <Card style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ color: colors.text }}>{job.quote.warrantyDays}-day warranty</Text>
              <Pill label={underWarranty ? `Active · ${left} day${left > 1 ? "s" : ""} left` : "Expired"} tone={underWarranty ? "ok" : "muted"} />
            </View>
            {job.warrantyEndsAt && (
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 8 }}>
                {underWarranty ? "Ends" : "Ended"} {fmtDate(job.warrantyEndsAt)}
              </Text>
            )}
          </Card>

          {notes.length > 0 && (
            <>
              <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Technician notes</Text>
              <Card style={{ marginBottom: 16 }}>
                {notes.map((e, i) => (
                  <Text key={i} style={{ color: colors.text, marginTop: i ? 8 : 0 }}>{e.note}</Text>
                ))}
              </Card>
            </>
          )}

          {underWarranty ? (
            <Button title="Raise a claim" onPress={() => router.push(`/claim/${job.id}` as Href)} />
          ) : (
            <Text style={{ color: colors.muted, textAlign: "center", fontSize: 13 }}>
              The warranty has ended, so a new claim can't be raised for this repair.
            </Text>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
