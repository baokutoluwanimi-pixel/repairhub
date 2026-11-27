import { Button, Chip, colors, ErrorText, Field } from "@/components/ui";
import { CATEGORIES, LIMITS, SERVICE_MODES } from "@/config";
import { api, ApiError } from "@/lib/api";
import { CategoryId, ServiceMode } from "@/types";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";

const DRAFT_KEY = "draft:new-request";

export default function NewRequest() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();

  const [category, setCategory] = useState<CategoryId | null>((params.category as CategoryId) ?? null);
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
  const [description, setDescription] = useState("");
  const [serviceMode, setServiceMode] = useState<ServiceMode | null>(null);
  const [preferredTime, setPreferredTime] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Restore a saved draft, so a failed submit never loses what was typed.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(DRAFT_KEY);
        if (raw) {
          const d = JSON.parse(raw);
          if (!params.category && d.category) setCategory(d.category);
          setBrand(d.brand ?? "");
          setModel(d.model ?? "");
          setDescription(d.description ?? "");
          setServiceMode(d.serviceMode ?? null);
          setPreferredTime(d.preferredTime ?? "");
          setPhotos(d.photos ?? []);
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ category, brand, model, description, serviceMode, preferredTime, photos })
    ).catch(() => {});
  }, [loaded, category, brand, model, description, serviceMode, preferredTime, photos]);

  async function addPhotos(fromCamera: boolean) {
    const room = LIMITS.maxPhotos - photos.length;
    if (room <= 0) return Alert.alert("Limit reached", `You can add up to ${LIMITS.maxPhotos} photos.`);

    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow access to add photos.");

    // quality 0.6 compresses the JPEG on the phone before upload.
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsMultipleSelection: true,
          selectionLimit: room,
          quality: 0.6,
        });
    if (result.canceled) return;

    const maxBytes = LIMITS.maxPhotoMB * 1024 * 1024;
    const ok = result.assets.filter((a) => !a.fileSize || a.fileSize <= maxBytes);
    if (ok.length < result.assets.length) {
      Alert.alert("Photo too large", `Each photo must be under ${LIMITS.maxPhotoMB}MB.`);
    }
    setPhotos((p) => [...p, ...ok.map((a) => a.uri)].slice(0, LIMITS.maxPhotos));
  }

  async function submit() {
    const e: Record<string, string> = {};
    if (!category) e.category = "Choose a category";
    if (!brand.trim()) e.brand = "Enter the brand";
    if (!model.trim()) e.model = "Enter the model";
    if (description.trim().length < 10) e.description = "Describe the problem (at least 10 characters)";
    if (!serviceMode) e.serviceMode = "Choose drop-off or home visit";
    if (!preferredTime.trim()) e.preferredTime = "Tell us when suits you";
    setErrors(e);
    if (Object.keys(e).length) return;

    setSubmitError(null);
    setLoading(true);
    try {
      const req = await api.createRequest({
        category: category!,
        brand: brand.trim(),
        model: model.trim(),
        description: description.trim(),
        serviceMode: serviceMode!,
        preferredTime: preferredTime.trim(),
        photos,
      });
      await AsyncStorage.removeItem(DRAFT_KEY); // only cleared after success
      router.replace(`/quotes/${req.id}` as Href);
    } catch (err) {
      // Draft stays saved, so the customer can just tap submit again.
      setSubmitError(err instanceof ApiError ? err.message : "Something went wrong. Your draft is saved.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontWeight: "600", marginBottom: 8 }}>Category</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.label} selected={category === c.id} onPress={() => setCategory(c.id)} />
        ))}
      </View>
      <ErrorText>{errors.category}</ErrorText>

      <View style={{ height: 12 }} />
      <Field label="Brand" value={brand} onChangeText={setBrand} placeholder="e.g. Samsung" error={errors.brand} />
      <Field label="Model" value={model} onChangeText={setModel} placeholder="e.g. Galaxy A14" error={errors.model} />
      <Field
        label="Describe the problem"
        value={description}
        onChangeText={setDescription}
        multiline
        placeholder="e.g. Screen cracked after a fall, touch still works"
        error={errors.description}
      />

      <Text style={{ fontWeight: "600", marginBottom: 8 }}>
        Photos ({photos.length}/{LIMITS.maxPhotos})
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 8 }}>
        {photos.map((uri) => (
          <Pressable key={uri} onPress={() => setPhotos((p) => p.filter((x) => x !== uri))} style={{ marginRight: 8, marginBottom: 8 }}>
            <Image source={{ uri }} style={{ width: 76, height: 76, borderRadius: 8 }} />
            <Text style={{ position: "absolute", top: 2, right: 6, color: "#fff", fontWeight: "800" }}>×</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 14 }}>
        <View style={{ flex: 1 }}><Button title="Take photo" variant="outline" onPress={() => addPhotos(true)} /></View>
        <View style={{ flex: 1 }}><Button title="Gallery" variant="outline" onPress={() => addPhotos(false)} /></View>
      </View>

      <Text style={{ fontWeight: "600", marginBottom: 8 }}>How should the repair happen?</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {SERVICE_MODES.map((m) => (
          <Chip key={m.id} label={m.label} selected={serviceMode === m.id} onPress={() => setServiceMode(m.id)} />
        ))}
      </View>
      <ErrorText>{errors.serviceMode}</ErrorText>

      <View style={{ height: 12 }} />
      <Field
        label="Preferred date and time"
        value={preferredTime}
        onChangeText={setPreferredTime}
        placeholder="e.g. Saturday 2pm"
        error={errors.preferredTime}
      />

      <ErrorText>{submitError}</ErrorText>
      <Button title="Submit request" onPress={submit} loading={loading} />
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 6 }}>
        Verified technicians in your area will send quotes within 48 hours.
      </Text>
    </ScrollView>
  );
}
