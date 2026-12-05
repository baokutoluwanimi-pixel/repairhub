import PhotoPicker from "@/components/PhotoPicker";
import { Button, Card, colors, daysLeft, ErrorText, Field, fmtDate, Header, Screen, TAB_SPACE } from "@/components/ui";
import { LIMITS } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Claim, Job } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";

const MIN_CHARS = 20;

export default function RaiseClaim() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<Claim | null>(null);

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

  async function submit() {
    if (!job) return;
    if (description.trim().length < MIN_CHARS) return setFormError(`Describe the problem in at least ${MIN_CHARS} characters.`);
    if (photos.length < 1) return setFormError("Add at least one photo of the problem.");
    setFormError(null);
    setSending(true);
    try {
      setSent(await api.createClaim(job.id, description.trim(), photos));
    } catch (e) {
      setFormError(e instanceof ApiError ? e.message : "Couldn't send your claim. Try again.");
    } finally {
      setSending(false);
    }
  }

  const left = job?.warrantyEndsAt ? daysLeft(job.warrantyEndsAt) : 0;

  return (
    <Screen>
      <Header title="Raise a claim" />
      {error ? (
        <View style={{ padding: 20 }}>
          <ErrorText>{error}</ErrorText>
          <Button title="Try again" onPress={load} />
        </View>
      ) : !job ? (
        <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />
      ) : sent ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28 }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center", marginBottom: 24 }}>
            <Ionicons name="checkmark-circle" size={64} color={colors.primary} />
          </View>
          <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text }}>Claim sent</Text>
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, marginBottom: 32, lineHeight: 21 }}>
            {job.quote.technician.name} has {LIMITS.claimResponseHours} hours to respond. If there's no response, an admin will review your claim.
          </Text>
          <View style={{ width: "100%" }}>
            <Button title="View repair record" onPress={() => router.replace(`/record/${job.id}` as Href)} />
            <Button title="Back to repairs" variant="outline" onPress={() => router.replace("/repairs" as Href)} />
          </View>
        </View>
      ) : left <= 0 ? (
        <View style={{ padding: 20 }}>
          <Text style={{ color: colors.muted, textAlign: "center", marginBottom: 16 }}>
            The warranty on this repair ended{job.warrantyEndsAt ? ` on ${fmtDate(job.warrantyEndsAt)}` : ""}, so a claim can't be raised.
          </Text>
          <Button title="Back" variant="outline" onPress={() => router.back()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }} keyboardShouldPersistTaps="handled">
          <Card style={{ marginBottom: 16 }}>
            <Text style={{ fontWeight: "800", fontSize: 18, color: colors.text }}>{job.device}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>
              Repaired by {job.quote.technician.name} · warranty ends {job.warrantyEndsAt ? fmtDate(job.warrantyEndsAt) : ""} ({left} day{left > 1 ? "s" : ""} left)
            </Text>
          </Card>

          <Field
            label="What's wrong?"
            placeholder="Describe the problem with the repair"
            multiline
            value={description}
            onChangeText={setDescription}
          />

          <PhotoPicker photos={photos} onChange={setPhotos} required />

          <Text style={{ color: colors.muted, fontSize: 12, marginVertical: 8 }}>
            The technician has {LIMITS.claimResponseHours} hours to respond. After that, an admin reviews your claim.
          </Text>
          <ErrorText>{formError}</ErrorText>
          <Button title="Send claim" onPress={submit} loading={sending} />
        </ScrollView>
      )}
    </Screen>
  );
}
