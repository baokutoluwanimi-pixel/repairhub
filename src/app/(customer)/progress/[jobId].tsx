import { Button, Card, colors, ErrorText, fmtDateTime, Header, money, Pill, PriceRow, Screen, TAB_SPACE, VerifiedPill } from "@/components/ui";
import { JOB_STATE_LABELS, SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { ChangeDecision, Job, JobState } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, Text, View } from "react-native";

// The main line of a repair. "awaiting_approval" sits inside the repairing step; "cancelled" is off the line.
const STEPS: JobState[] = ["booked", "diagnosed", "parts_ordered", "repairing", "ready", "completed"];

function stepIndex(state: JobState) {
  if (state === "awaiting_approval") return STEPS.indexOf("repairing");
  return STEPS.indexOf(state); // -1 for cancelled
}

export default function RepairProgress() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deciding, setDeciding] = useState<ChangeDecision | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setJob(await api.getJob(jobId));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load this repair");
    }
  }, [jobId]);

  // Reload every time the screen comes back into view, so a status change shows up.
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function decide(decision: ChangeDecision) {
    setDeciding(decision);
    try {
      setJob(await api.respondToChange(jobId, decision));
    } catch (e) {
      Alert.alert("Couldn't save your decision", e instanceof ApiError ? e.message : "Try again");
      load();
    } finally {
      setDeciding(null);
    }
  }

  function confirmReject() {
    if (!job) return;
    Alert.alert(
      "Reject the extra work?",
      `The repair will be cancelled and you will owe the diagnosis fee of ${money(job.quote.diagnosisFee)}.`,
      [
        { text: "Go back", style: "cancel" },
        { text: "Reject and cancel", style: "destructive", onPress: () => decide("reject") },
      ]
    );
  }

  const idx = job ? stepIndex(job.state) : -1;
  const mode = SERVICE_MODES.find((m) => m.id === job?.serviceMode)?.label;
  const change = job?.changeRequest;

  return (
    <Screen>
      <Header title="Repair progress" />
      {error && !job ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !job ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
              tintColor={colors.primary}
            />
          }
        >
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontWeight: "800", fontSize: 18, color: colors.text }}>{job.device}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
              <Text style={{ color: colors.text, marginRight: 8 }}>{job.quote.technician.name}</Text>
              <VerifiedPill verified={job.quote.technician.identityVerified} />
            </View>
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: 8 }}>
              {mode} · {fmtDateTime(job.scheduledAt)}
            </Text>
            <Text style={{ color: colors.primaryDark, fontWeight: "700", marginTop: 8 }}>
              Total {money(job.finalTotal ?? job.quote.total)}
            </Text>
          </Card>

          {job.state === "cancelled" && (
            <Card style={{ marginBottom: 16, borderWidth: 1.5, borderColor: colors.danger }}>
              <Pill label="Cancelled" tone="danger" />
              <Text style={{ color: colors.text, marginTop: 8 }}>
                This repair was cancelled. The diagnosis fee of {money(job.quote.diagnosisFee)} is still owed to the technician.
              </Text>
            </Card>
          )}

          {job.state === "awaiting_approval" && change && (
            <Card style={{ marginBottom: 16, borderWidth: 1.5, borderColor: colors.warn }}>
              <Pill label="Needs your decision" tone="warn" />
              <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginTop: 10 }}>Extra work found</Text>
              <Text style={{ color: colors.text, marginTop: 6, lineHeight: 20 }}>{change.description}</Text>
              <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
              <PriceRow label="Original total" value={money(job.quote.total)} />
              <PriceRow label="Extra work" value={`+ ${money(change.extraCost)}`} />
              <PriceRow label="New total" value={money(change.newTotal)} bold />
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8, marginBottom: 6 }}>
                The repair is paused until you decide.
              </Text>
              <Button title="Approve extra work" loading={deciding === "approve"} disabled={!!deciding} onPress={() => decide("approve")} />
              <Button title="Keep original scope" variant="outline" loading={deciding === "original_scope"} disabled={!!deciding} onPress={() => decide("original_scope")} />
              <Text onPress={deciding ? undefined : confirmReject} style={{ color: colors.danger, fontWeight: "600", textAlign: "center", paddingVertical: 10 }}>
                Reject and cancel repair
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center" }}>
                Rejecting cancels the job. You will owe the diagnosis fee ({money(job.quote.diagnosisFee)}).
              </Text>
            </Card>
          )}

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 10 }}>Status</Text>
          <Card style={{ marginBottom: 16 }}>
            {STEPS.map((st, i) => {
              const done = i < idx || (i === idx && job.state === "completed");
              const current = i === idx && !done;
              const event = job.events.find((e) => e.state === st);
              const last = i === STEPS.length - 1;
              return (
                <View key={st} style={{ flexDirection: "row", minHeight: last ? 28 : 56 }}>
                  <View style={{ alignItems: "center", width: 28, marginRight: 12 }}>
                    <View
                      style={{
                        width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center",
                        backgroundColor: done ? colors.primary : colors.card,
                        borderWidth: 2, borderColor: done || current ? colors.primary : colors.border,
                      }}
                    >
                      {done ? <Ionicons name="checkmark" size={13} color="#fff" /> : current ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
                    </View>
                    {!last && <View style={{ flex: 1, width: 2, backgroundColor: i < idx ? colors.primary : colors.border }} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 14 }}>
                    <Text style={{ fontWeight: current ? "700" : "500", color: done || current ? colors.text : colors.muted }}>
                      {JOB_STATE_LABELS[st]}
                      {current && job.state === "awaiting_approval" ? " (paused)" : ""}
                    </Text>
                    {event && <Text style={{ color: colors.muted, fontSize: 12 }}>{fmtDateTime(event.at)}</Text>}
                    {event?.note ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{event.note}</Text> : null}
                  </View>
                </View>
              );
            })}
          </Card>

          {job.state === "ready" && (
            <Button
              title="Confirm and record payment"
              onPress={() => router.push(`/confirm/${job.id}` as Href)}
            />
          )}
          {job.state === "completed" && (
            <Button title="View repair record" onPress={() => router.push(`/record/${job.id}` as Href)} />
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
