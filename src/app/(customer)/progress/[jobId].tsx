import { Button, Card, colors, ErrorText, fmtDateTime, Header, money, Pill, PriceRow, Screen, TAB_SPACE } from "@/components/ui";
import { JOB_STATE_LABELS, SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { ChangeDecision, Job, JobState } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Linking, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";

const GRADE_LABEL = { original: "Original", compatible: "Compatible", used: "Used" } as const;

// The main line of a repair. "Parts ordered" is optional (PRD), so it only shows when the job went through it.
// "Awaiting approval" is also optional (only when the technician asked for a change). "cancelled" is off the line.
const ALL_STEPS: JobState[] = ["booked", "diagnosed", "parts_ordered", "awaiting_approval", "repairing", "ready", "completed"];

function stepsFor(job: Job): JobState[] {
  const has = (st: JobState) => job.state === st || job.events.some((e) => e.state === st);
  return ALL_STEPS.filter((st) => (st !== "parts_ordered" && st !== "awaiting_approval") || has(st));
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
  const idx = job ? steps.indexOf(job.state) : -1;
  // A cancelled job is off the main line: show every step it actually reached as complete, and nothing as current or next.
  const isCancelled = job?.state === "cancelled";
  const lastReached = job && isCancelled ? steps.reduce((m, st, i) => (job.events.some((e) => e.state === st) ? i : m), -1) : idx;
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
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, flex: 1, paddingRight: 10 }}>{job.device}</Text>
              {job.quote.technician.identityVerified ? (
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12, backgroundColor: colors.soft, borderWidth: 1, borderColor: "#B9C6F2" }}>
                  <Ionicons name="shield-checkmark-outline" size={12} color={colors.primaryDark} style={{ marginRight: 3 }} />
                  <Text style={{ fontSize: 11, fontWeight: "600", color: colors.primaryDark }}>Identity verified</Text>
                </View>
              ) : (
                <Pill label="Not verified" tone="muted" />
              )}
            </View>
            <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
            <View style={{ flexDirection: "row" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, color: colors.primary, marginBottom: 2 }}>Service mode</Text>
                <Text style={{ fontSize: 13, color: colors.text }}>{mode}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, color: colors.primary, marginBottom: 2 }}>Booked for</Text>
                <Text style={{ fontSize: 13, color: colors.text }}>{fmtDateTime(job.scheduledAt)}</Text>
              </View>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
              <Text style={{ fontSize: 13, color: colors.primaryDark, fontWeight: "600" }}>{job.quote.technician.name}</Text>
              <Text style={{ color: colors.text, fontWeight: "800" }}>{money(job.finalTotal ?? job.quote.total)}</Text>
            </View>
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
            <>
              <Card style={{ marginBottom: 16, borderWidth: 1.5, borderColor: colors.danger, backgroundColor: colors.dangerSoft }}>
                <View style={{ flexDirection: "row" }}>
                  <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: "#FBEFD0", alignItems: "center", justifyContent: "center", marginRight: 12 }}>
                    <Ionicons name="warning-outline" size={16} color="#9A6B00" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Pill label="Awaiting approval" tone="danger" />
                    <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginTop: 8 }}>Work is paused</Text>
                    <Text style={{ color: colors.muted, marginTop: 4, lineHeight: 19 }}>
                      {job.quote.technician.name.split(" ")[0]} has requested a price change. Review it before work continues.
                    </Text>
                  </View>
                </View>
              </Card>

              <Card style={{ marginBottom: 16 }}>
                <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 10 }}>Requested change</Text>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" }}>
                  <View>
                    <Text style={{ fontSize: 11, color: colors.muted }}>New total</Text>
                    <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text }}>{money(change.newTotal)}</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={{ fontSize: 11, color: colors.muted }}>Original total</Text>
                    <Text style={{ fontWeight: "700", color: colors.muted, textDecorationLine: "line-through" }}>{money(job.quote.total)}</Text>
                  </View>
                </View>
                <View style={{ borderWidth: 1, borderColor: colors.primary, borderRadius: 10, padding: 12, marginTop: 12, marginBottom: 8 }}>
                  <Text style={{ fontSize: 11, color: colors.muted, marginBottom: 2 }}>Reason</Text>
                  <Text style={{ color: colors.text, lineHeight: 20 }}>{change.description}</Text>
                </View>
                {change.lines.map((l, i) => (
                  <PriceRow key={i} label={l.name} note={`${GRADE_LABEL[l.grade]} part`} value={`+ ${money(l.cost)}`} />
                ))}
                <View style={{ marginTop: 8 }}>
                  <Button title="Approve change" loading={deciding === "approve"} disabled={!!deciding} onPress={() => decide("approve")} />
                  {change.originalScopePossible && (
                    <Button title="Keep original scope" variant="outline" loading={deciding === "original_scope"} disabled={!!deciding} onPress={() => decide("original_scope")} />
                  )}
                  <Button title="Reject change" variant="outline" disabled={!!deciding} loading={deciding === "reject"} onPress={confirmReject} />
                </View>
                <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 4 }}>
                  {reachedDiagnosed
                    ? `Rejecting cancels the job. You will owe the diagnosis fee (${money(job.quote.diagnosisFee)}).`
                    : "Rejecting cancels the job. Nothing is owed."}
                </Text>
              </Card>
            </>
          )}

          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 12 }}>Job timeline</Text>
            {steps.map((st, i) => {
              const done = isCancelled ? i <= lastReached : i < idx || (i === idx && job.state === "completed");
              const current = !isCancelled && i === idx && !done;
              const event = job.events.find((e) => e.state === st);
              const last = i === steps.length - 1;
              const tag = done ? "Complete" : current ? "Current" : !isCancelled && i === idx + 1 ? "Next" : "";
              return (
                <View key={st} style={{ flexDirection: "row", minHeight: last ? 28 : 56 }}>
                  <View style={{ alignItems: "center", width: 28, marginRight: 12 }}>
                    <View
                      style={{
                        width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center",
                        backgroundColor: done ? colors.primary : current ? colors.card : colors.soft,
                        borderWidth: current ? 2 : 0, borderColor: colors.primary,
                      }}
                    >
                      {done ? <Ionicons name="checkmark" size={13} color="#fff" /> : current ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
                    </View>
                    {!last && <View style={{ flex: 1, width: 2, backgroundColor: i < (isCancelled ? lastReached : idx) ? colors.primary : colors.soft }} />}
                  </View>
                  <View style={{ flex: 1, paddingBottom: 14 }}>
                    <Text style={{ fontWeight: current ? "700" : "500", color: done || current ? colors.text : colors.muted }}>
                      {JOB_STATE_LABELS[st]}
                    </Text>
                    {tag ? <Text style={{ color: colors.primary, fontSize: 11 }}>{tag}</Text> : null}
                    {event && <Text style={{ color: colors.muted, fontSize: 11 }}>{fmtDateTime(event.at)}</Text>}
                    {event?.note ? <Text style={{ color: colors.text, fontSize: 13, marginTop: 2 }}>{event.note}</Text> : null}
                  </View>
                </View>
              );
            })}
          </Card>

          {job.state === "awaiting_approval" && (
            <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", marginBottom: 8 }}>
              Nothing moves while this change is waiting for your decision.
            </Text>
          )}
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
