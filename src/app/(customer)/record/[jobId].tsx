import { partLabel } from "@/components/QuoteSummary";
import { Button, Card, colors, daysLeft, ErrorText, fmtDate, fmtDateTime, Header, money, Pill, PriceRow, Screen, TAB_SPACE } from "@/components/ui";
import { LIMITS } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Claim, ClaimStatus, Job } from "@/types";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Text, View } from "react-native";

const PAY_LABEL = { cash: "Cash", transfer: "Bank transfer" } as const;

const CLAIM_PILL: Record<ClaimStatus, { label: string; tone: "info" | "warn" | "ok" | "muted" }> = {
  open: { label: "Waiting for technician", tone: "warn" },
  technician_responded: { label: "Technician responded", tone: "info" },
  escalated: { label: "With an admin", tone: "info" },
  resolved: { label: "Resolved", tone: "ok" },
};

const H = { fontWeight: "600", color: colors.text, marginBottom: 8 } as const;

export default function RepairRecord() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [claim, setClaim] = useState<Claim | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [j, c] = await Promise.all([api.getJob(jobId), api.getClaimForJob(jobId)]);
      setJob(j);
      setClaim(c);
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
  const notes = job?.events.filter((e) => e.note) ?? [];
  const parts = job ? job.partsUsed ?? job.quote.parts : [];
  const photos = job?.readyPhotos ?? [];
  const claimOpen = !!claim && claim.status !== "resolved";
  const hoursLeft = claim ? Math.max(0, Math.ceil((new Date(claim.respondBy).getTime() - Date.now()) / 3600_000)) : 0;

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
          <Card style={{ marginBottom: 20 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "700", fontSize: 16, color: colors.text, flex: 1, paddingRight: 10 }}>{job.device}</Text>
              <Pill label="Completed" tone="muted" />
            </View>
            <Text style={{ color: colors.muted, fontSize: 13, marginTop: 8 }}>Repaired by {job.quote.technician.name}</Text>
            {job.completedAt ? <Text style={{ color: colors.muted, fontSize: 13, marginTop: 2 }}>Completed {fmtDate(job.completedAt)}</Text> : null}
          </Card>

          <Text style={H}>What was fitted</Text>
          <Card style={{ marginBottom: 20 }}>
            {parts.length === 0 ? <Text style={{ color: colors.muted }}>No parts were recorded for this repair.</Text> : null}
            {parts.map((p, i) => (
              <PriceRow key={i} label={partLabel(p)} value={money(p.cost)} />
            ))}
          </Card>

          <Text style={H}>What you paid</Text>
          <Card style={{ marginBottom: 20 }}>
            <Text style={{ fontWeight: "800", fontSize: 18, color: colors.text }}>{money(total)}</Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
              Recorded{job.paymentMethod ? ` · ${PAY_LABEL[job.paymentMethod]}` : ""}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>
              Includes diagnosis {money(job.quote.diagnosisFee)} and labour {money(job.quote.labour)}
              {extra > 0 ? `, plus ${money(extra)} approved extra work` : ""}.
            </Text>
          </Card>

          <Text style={H}>Warranty</Text>
          <Text style={{ color: colors.muted, fontSize: 13, marginBottom: 20 }}>
            {job.quote.warrantyDays} days{job.warrantyEndsAt ? ` · ${underWarranty ? "Ends" : "Ended"} ${fmtDate(job.warrantyEndsAt)}` : ""}
          </Text>

          {photos.length > 0 && (
            <>
              <Text style={H}>Repair photos</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
                {photos.map((uri) => (
                  <Image key={uri} source={{ uri }} style={{ width: 92, height: 92, borderRadius: 12, marginRight: 8, marginBottom: 8 }} />
                ))}
              </View>
            </>
          )}

          {notes.length > 0 && (
            <>
              <Text style={H}>Technician notes</Text>
              <Card style={{ marginBottom: 20 }}>
                {notes.map((e, i) => (
                  <Text key={i} style={{ color: colors.text, marginTop: i ? 8 : 0 }}>{e.note}</Text>
                ))}
              </Card>
            </>
          )}

          {claim && (
            <>
              <Text style={H}>Your claim</Text>
              <Card style={{ marginBottom: 20 }}>
                <Pill label={CLAIM_PILL[claim.status].label} tone={CLAIM_PILL[claim.status].tone} />
                <Text style={{ color: colors.text, marginTop: 8 }}>{claim.description}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Raised {fmtDateTime(claim.createdAt)}</Text>
                {claim.status === "open" && (
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>
                    {hoursLeft > 0
                      ? `The technician has about ${hoursLeft}h left to respond (${LIMITS.claimResponseHours}h in total). After that an admin steps in.`
                      : "The technician's response time has passed. An admin will review your claim."}
                  </Text>
                )}
              </Card>
            </>
          )}

          {underWarranty && !claimOpen && job.warrantyEndsAt && (
            <Card style={{ marginBottom: 12, backgroundColor: colors.soft, borderWidth: 1.5, borderColor: colors.primary }}>
              <Text style={{ fontWeight: "600", color: colors.text }}>Warranty active</Text>
              <Text style={{ color: colors.text, fontSize: 13, marginTop: 8, lineHeight: 19 }}>
                If the same fault returns before {fmtDate(job.warrantyEndsAt)}, raise a claim with a description and at least one photo.
              </Text>
            </Card>
          )}

          {claimOpen ? null : underWarranty ? (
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
