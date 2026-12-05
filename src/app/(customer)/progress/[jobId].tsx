import { Button, Card, colors, ErrorText, fmtDateTime, Header, money, Pill, PriceRow, Screen, TAB_SPACE, VerifiedPill } from "@/components/ui";
import { JOB_STATE_LABELS, SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { ChangeDecision, Job, JobState } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";

const GRADE_LABEL = { original: "Original", compatible: "Compatible", used: "Used" } as const;

// The main line of a repair. "Parts ordered" is optional (PRD), so it only shows when the job went through it.
// "awaiting_approval" sits inside the repairing step; "cancelled" is off the line.
const ALL_STEPS: JobState[] = ["booked", "diagnosed", "parts_ordered", "repairing", "ready", "completed"];

function stepsFor(job: Job): JobState[] {
  const usedParts = job.state === "parts_ordered" || job.events.some((e) => e.state === "parts_ordered");
  return ALL_STEPS.filter((s) => s !== "parts_ordered" || usedParts);
}

export default function RepairProgress() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [deciding, setDeciding] = useState<ChangeDecision | "cancel" | null>(null);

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

  const reachedDiagnosed = !!job?.events.some((e) => e.state === "diagnosed");

  function confirmReject() {
    if (!job) return;
    Alert.alert(
      "Reject the extra work?",
      reachedDiagnosed
        ? `The repair will be cancelled and you will owe the diagnosis fee of ${money(job.quote.diagnosisFee)}.`
        : "The repair will be cancelled. Nothing is owed because the technician hasn't diagnosed it yet.",
      [
        { text: "Go back", style: "cancel" },
        { text: "Reject and cancel", style: "destructive", onPress: () => decide("reject") },
      ]
    );
  }

  function confirmCancelBooking() {
    if (!job) return;
    Alert.alert("Cancel this booking?", "Nothing is owed because the work hasn't started.", [
      { text: "Keep booking", style: "cancel" },
      {
        text: "Cancel booking",
        style: "destructive",
        onPress: async () => {
          setDeciding("cancel");
          try {
            setJob(await api.cancelJob(job.id));
          } catch (e) {
            Alert.alert("Couldn't cancel", e instanceof ApiError ? e.message : "Try again");
            load();
          } finally {
            setDeciding(null);
          }
        },
      },
    ]);
  }

  const steps = job ? stepsFor(job) : [];
  const idx = job ? steps.indexOf(job.state === "awaiting_approval" ? "repairing" : job.state) : -1;
  const mode = SERVICE_MODES.find((m) => m.id === job?.serviceMode)?.label;
  const change = job?.changeRequest;
  const cancelNote = job?.events.filter((e) => e.state === "cancelled").pop()?.note;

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

          {job.contact && job.state !== "cancelled" && (
            <Card style={{ marginBottom: 16 }}>
              <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Your technician</Text>
              <Pressable
                onPress={() => Linking.openURL(`tel:${job.contact!.phone.replace(/\s/g, "")}`)}
                style={{ flexDirection: "row", alignItems: "center", paddingVertical: 4 }}
              >
                <Ionicons name="call-outline" size={18} color={colors.primary} style={{ marginRight: 10 }} />
                <Text style={{ color: colors.primaryDark, fontWeight: "600" }}>{job.contact.phone}</Text>
              </Pressable>
              {job.serviceMode === "drop_off" && job.contact.workshopAddress ? (
                <View style={{ flexDirection: "row", alignItems: "flex-start", paddingVertical: 4 }}>
                  <Ionicons name="location-outline" size={18} color={colors.primary} style={{ marginRight: 10, marginTop: 1 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.muted, fontSize: 12 }}>Drop your device at</Text>
                    <Text style={{ color: colors.text }}>{job.contact.workshopAddress}</Text>
                  </View>
                </View>
              ) : job.serviceMode === "home_visit" ? (
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                  The technician will visit you at the address on your request.
                </Text>
              ) : null}
            </Card>
          )}

          {job.state === "cancelled" && (
            <Card style={{ marginBottom: 16, borderWidth: 1.5, borderColor: colors.danger }}>
              <Pill label="Cancelled" tone="danger" />
              {cancelNote ? <Text style={{ color: colors.text, marginTop: 8 }}>{cancelNote}</Text> : null}
              <Text style={{ color: colors.text, marginTop: 6 }}>
                {reachedDiagnosed
                  ? `The diagnosis fee of ${money(job.quote.diagnosisFee)} is owed to the technician.`
                  : "Nothing is owed."}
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
              {change.lines.map((l, i) => (
                <PriceRow key={i} label={l.name} note={`${GRADE_LABEL[l.grade]} part`} value={`+ ${money(l.cost)}`} />
              ))}
              <PriceRow label="New total" value={money(change.newTotal)} bold />
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8, marginBottom: 6 }}>
                The repair is paused until you decide.
              </Text>
              <Button title="Approve extra work" loading={deciding === "approve"} disabled={!!deciding} onPress={() => decide("approve")} />
              {change.originalScopePossible && (
                <Button title="Keep original scope" variant="outline" loading={deciding === "original_scope"} disabled={!!deciding} onPress={() => decide("original_scope")} />
              )}
              <Text onPress={deciding ? undefined : confirmReject} style={{ color: colors.danger, fontWeight: "600", textAlign: "center", paddingVertical: 10 }}>
                Reject and cancel repair
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center" }}>
                {reachedDiagnosed
                  ? `Rejecting cancels the job. You will owe the diagnosis fee (${money(job.quote.diagnosisFee)}).`
                  : "Rejecting cancels the job. Nothing is owed."}
              </Text>
            </Card>
          )}

          <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 10 }}>Status</Text>
          <Card style={{ marginBottom: 16 }}>
            {steps.map((st, i) => {
              const done = i < idx || (i === idx && job.state === "completed");
              const current = i === idx && !done;
              const event = job.events.find((e) => e.state === st);
              const last = i === steps.length - 1;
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

          {job.state === "booked" && (
            <Text
              onPress={deciding ? undefined : confirmCancelBooking}
              style={{ color: colors.danger, fontWeight: "600", textAlign: "center", paddingVertical: 10 }}
            >
              {deciding === "cancel" ? "Cancelling..." : "Cancel booking"}
            </Text>
          )}
          {job.state === "ready" && (
            <Button title="Confirm and record payment" onPress={() => router.push(`/confirm/${job.id}` as Href)} />
          )}
          {job.state === "completed" && (
            <Button title="View repair record" onPress={() => router.push(`/record/${job.id}` as Href)} />
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
