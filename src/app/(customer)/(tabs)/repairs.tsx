import { Card, Chip, colors, ErrorText, fmtDate, money, Pill, Screen, TAB_SPACE } from "@/components/ui";
import { CATEGORIES, JOB_STATE_LABELS } from "@/config";
import { api, ApiError } from "@/lib/api";
import { mockRequest } from "@/mockData";
import { Job, JobState } from "@/types";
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

export default function Repairs() {
  const router = useRouter();
  const [tab, setTab] = useState<"active" | "history">("active");
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setError(null);
      api.getMyJobs().then(setJobs).catch((e) => setError(e instanceof ApiError ? e.message : "Couldn't load your repairs"));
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
            {/* Temporary: the one mock request that has quotes waiting. Replace with api.getMyRequests when the endpoint exists. */}
            <Pressable onPress={() => router.push(`/quotes/${mockRequest.id}` as Href)} style={{ marginTop: 12 }}>
              <Card>
                <Pill label={`${mockRequest.quoteCount} quotes waiting`} tone="info" />
                <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginTop: 8 }}>{mockRequest.brand} {mockRequest.model}</Text>
                <Text style={{ color: colors.muted, marginTop: 2 }}>{CATEGORIES.find((c) => c.id === mockRequest.category)?.label} · {mockRequest.area}</Text>
                <Text style={{ color: colors.primaryDark, marginTop: 10, fontWeight: "600" }}>Tap to compare quotes</Text>
              </Card>
            </Pressable>

            {active.map((j) => (
              <JobCard key={j.id} job={j} onPress={() => openJob(j)} />
            ))}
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
  return (
    <Pressable onPress={onPress} style={{ marginTop: 12 }}>
      <Card style={{ flexDirection: "row", alignItems: "center" }}>
        <View style={{ flex: 1 }}>
          <Pill label={JOB_STATE_LABELS[job.state]} tone={TONE[job.state] ?? "info"} />
          <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, marginTop: 8 }}>{job.device}</Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>
            {job.quote.technician.name} · {money(job.finalTotal ?? job.quote.total)}
          </Text>
          {job.state === "completed" && job.completedAt ? (
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Completed {fmtDate(job.completedAt)}</Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.primary} />
      </Card>
    </Pressable>
  );
}
