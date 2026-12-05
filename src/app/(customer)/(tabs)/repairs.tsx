import { Card, Chip, colors, daysLeft, ErrorText, fmtDate, money, Pill, Screen, TAB_SPACE } from "@/components/ui";
import { CATEGORIES, JOB_STATE_LABELS } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Job, JobState, RepairRequest } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

const TONE: Partial<Record<JobState, "info" | "ok" | "warn" | "danger" | "muted">> = {
  awaiting_approval: "warn",
  ready: "ok",
  completed: "ok",
  cancelled: "danger",
};

function windowLeft(deadline: string) {
  const ms = new Date(deadline).getTime() - Date.now();
  if (ms <= 0) return "Quote window closed";
  return `${Math.floor(ms / 3600_000)}h left to choose`;
}

export default function Repairs() {
  const router = useRouter();
  const [tab, setTab] = useState<"active" | "history">("active");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [requests, setRequests] = useState<RepairRequest[]>([]);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setError(null);
      Promise.all([api.getMyJobs(), api.getMyRequests()])
        .then(([j, r]) => {
          setJobs(j);
          setRequests(r);
        })
        .catch((e) => setError(e instanceof ApiError ? e.message : "Couldn't load your repairs"));
    }, [])
  );

  const closed = (j: Job) => j.state === "completed" || j.state === "cancelled";
  const active = (jobs ?? []).filter((j) => !closed(j));
  const history = (jobs ?? []).filter(closed);

  function openJob(j: Job) {
    router.push((j.state === "completed" ? `/record/${j.id}` : `/progress/${j.id}`) as Href);
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }}>
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text, marginBottom: 16 }}>Repairs</Text>
        <View style={{ flexDirection: "row", marginBottom: 6 }}>
          <Chip label="Active" selected={tab === "active"} onPress={() => setTab("active")} />
          <Chip label="History" selected={tab === "history"} onPress={() => setTab("history")} />
        </View>

        <ErrorText>{error}</ErrorText>
        {!jobs && !error && <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />}

        {tab === "active" && jobs && (
          <>
            {requests.map((r) => (
              <Pressable key={r.id} onPress={() => router.push(`/quotes/${r.id}` as Href)} style={{ marginTop: 12 }}>
                <Card>
                  <Pill label={r.quoteCount > 0 ? `${r.quoteCount} quotes waiting` : "Waiting for quotes"} tone="info" />
                  <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginTop: 8 }}>{r.brand} {r.model}</Text>
                  <Text style={{ color: colors.muted, marginTop: 2 }}>{CATEGORIES.find((c) => c.id === r.category)?.label} · {r.area}</Text>
                  <Text style={{ color: colors.primaryDark, marginTop: 10, fontWeight: "600" }}>
                    {windowLeft(r.quoteDeadline)}{r.quoteCount > 0 ? " · tap to compare" : ""}
                  </Text>
                </Card>
              </Pressable>
            ))}

            {active.map((j) => (
              <JobCard key={j.id} job={j} onPress={() => openJob(j)} />
            ))}

            {requests.length === 0 && active.length === 0 && (
              <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>
                No active repairs. Start a request from the Dashboard.
              </Text>
            )}
          </>
        )}

        {tab === "history" && jobs && (
          history.length === 0 ? (
            <Text style={{ color: colors.muted, textAlign: "center", marginTop: 40 }}>
              Completed repairs, parts used and warranty end dates will appear here.
            </Text>
          ) : (
            history.map((j) => <JobCard key={j.id} job={j} onPress={() => openJob(j)} />)
          )
        )}
      </ScrollView>
    </Screen>
  );
}

function JobCard({ job, onPress }: { job: Job; onPress: () => void }) {
  const warrantyLeft = job.warrantyEndsAt ? daysLeft(job.warrantyEndsAt) : 0;
  return (
    <Pressable onPress={onPress} style={{ marginTop: 12 }}>
      <Card style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Pill label={JOB_STATE_LABELS[job.state]} tone={TONE[job.state] ?? "info"} />
          <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginTop: 8 }}>{job.device}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>
            {job.quote.technician.name} · {money(job.finalTotal ?? job.quote.total)}
          </Text>
          {job.state === "completed" && job.warrantyEndsAt ? (
            <Text style={{ color: warrantyLeft > 0 ? colors.ok : colors.muted, fontSize: 12, marginTop: 2 }}>
              {warrantyLeft > 0 ? "Warranty ends" : "Warranty ended"} {fmtDate(job.warrantyEndsAt)}
            </Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.primary} />
      </Card>
    </Pressable>
  );
}
