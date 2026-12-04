import { Button, Card, colors, daysLeft, ErrorText, Field, fmtDate, Header, Screen, TAB_SPACE } from "@/components/ui";
import { LIMITS } from "@/config";
import { api, ApiError } from "@/lib/api";
import { Claim, Job } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Href, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from "react-native";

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

  async function pick(fromCamera: boolean) {
    const room = LIMITS.maxPhotos - photos.length;
    if (room <= 0) return Alert.alert("Limit reached", `You can add up to ${LIMITS.maxPhotos} photos.`);

    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow access to add photos.");

    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: room, quality: 0.6 });
    if (result.canceled) return;

    const maxBytes = LIMITS.maxPhotoMB * 1024 * 1024;
    const ok = result.assets.filter((a) => !a.fileSize || a.fileSize <= maxBytes);
    if (ok.length < result.assets.length) Alert.alert("Photo too large", `Each photo must be under ${LIMITS.maxPhotoMB}MB.`);
    setPhotos((p) => [...p, ...ok.map((a) => a.uri)].slice(0, LIMITS.maxPhotos));
  }

  async function submit() {
    if (!job) return;
    if (description.trim().length < MIN_CHARS) return setFormError(`Describe the problem in at least ${MIN_CHARS} characters.`);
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
            <Button title="Back to repairs" onPress={() => router.replace("/repairs" as Href)} />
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

          <Text style={{ fontWeight: "500", color: colors.text, fontSize: 13, marginBottom: 8 }}>
            Photos (optional, up to {LIMITS.maxPhotos})
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 8 }}>
            {photos.map((uri) => (
              <View key={uri} style={{ marginRight: 8, marginBottom: 8 }}>
                <Image source={{ uri }} style={{ width: 84, height: 84, borderRadius: 12 }} />
                <Pressable
                  onPress={() => setPhotos((p) => p.filter((x) => x !== uri))}
                  hitSlop={8}
                  style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center" }}
                >
                  <Ionicons name="close" size={14} color="#fff" />
                </Pressable>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", marginBottom: 8 }}>
            <View style={{ flex: 1, marginRight: 6 }}>
              <Button title="Take photo" variant="outline" onPress={() => pick(true)} />
            </View>
            <View style={{ flex: 1, marginLeft: 6 }}>
              <Button title="From gallery" variant="outline" onPress={() => pick(false)} />
            </View>
          </View>

          <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 6 }}>
            The technician has {LIMITS.claimResponseHours} hours to respond. After that, an admin reviews your claim.
          </Text>
          <ErrorText>{formError}</ErrorText>
          <Button title="Send claim" onPress={submit} loading={sending} />
        </ScrollView>
      )}
    </Screen>
  );
}
