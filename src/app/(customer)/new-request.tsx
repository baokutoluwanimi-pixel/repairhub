import { Button, Chip, ErrorText, Field, Header, RadioCard, Screen, TAB_SPACE, colors } from "@/components/ui";
import { CATEGORIES, LIMITS, SERVICE_MODES } from "@/config";
import { CategoryId, ServiceMode } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";

export const DRAFT_KEY = "draft:new-request";

export type Draft = {
  category: CategoryId | null;
  device: string;
  description: string;
  serviceMode: ServiceMode | null;
  area: string;
  photos: string[];
};

export default function NewRequest() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();

  const [category, setCategory] = useState<CategoryId | null>((params.category as CategoryId) ?? null);
  const [device, setDevice] = useState("");
  const [description, setDescription] = useState("");
  const [serviceMode, setServiceMode] = useState<ServiceMode | null>(null);
  const [area, setArea] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loaded, setLoaded] = useState(false);

  // Restore a saved draft, so nothing typed is ever lost.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(DRAFT_KEY);
        if (raw) {
          const d: Partial<Draft> = JSON.parse(raw);
          if (!params.category && d.category) setCategory(d.category);
          setDevice(d.device ?? "");
          setDescription(d.description ?? "");
          setServiceMode(d.serviceMode ?? null);
          setArea(d.area ?? "");
          setPhotos(d.photos ?? []);
        }
      } catch {}
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const d: Draft = { category, device, description, serviceMode, area, photos };
    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(d)).catch(() => {});
  }, [loaded, category, device, description, serviceMode, area, photos]);

  async function pick(fromCamera: boolean) {
    const room = LIMITS.maxPhotos - photos.length;
    if (room <= 0) return Alert.alert("Limit reached", `You can add up to ${LIMITS.maxPhotos} photos.`);

    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return Alert.alert("Permission needed", "Allow access to add photos.");

    // quality 0.6 compresses the JPEG on the phone before upload.
    const result = fromCamera
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, selectionLimit: room, quality: 0.6 });
    if (result.canceled) return;

    const maxBytes = LIMITS.maxPhotoMB * 1024 * 1024;
    const ok = result.assets.filter((a) => !a.fileSize || a.fileSize <= maxBytes);
    if (ok.length < result.assets.length) Alert.alert("Photo too large", `Each photo must be under ${LIMITS.maxPhotoMB}MB.`);
    setPhotos((p) => [...p, ...ok.map((a) => a.uri)].slice(0, LIMITS.maxPhotos));
  }

  function addPhotos() {
    Alert.alert("Add photos", undefined, [
      { text: "Take photo", onPress: () => pick(true) },
      { text: "Choose from gallery", onPress: () => pick(false) },
      { text: "Cancel", style: "cancel" },
    ]);
  }

  function next() {
    const e: Record<string, string> = {};
    if (!category) e.category = "Choose a category";
    if (!device.trim()) e.device = "Enter the device, e.g. iPhone 13";
    if (description.trim().length < 10) e.description = "Describe the problem (at least 10 characters)";
    if (!serviceMode) e.serviceMode = "Choose drop-off or home visit";
    if (!area.trim()) e.area = "Enter your area";
    setErrors(e);
    if (Object.keys(e).length) return;
    router.push("/review-request" as Href);
  }

  return (
    <Screen>
      <Header title="Repair request" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 10 }}>What needs repair?</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} label={c.label} selected={category === c.id} onPress={() => setCategory(c.id)} />
          ))}
        </View>
        <ErrorText>{errors.category}</ErrorText>
        <View style={{ height: 8 }} />
        <Field value={device} onChangeText={setDevice} placeholder="Device, e.g. iPhone 13" error={errors.device} />

        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Describe the problem</Text>
        <Field
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Explain what happened and what is not working..."
          error={errors.description}
        />

        <Text style={{ fontWeight: "600", color: colors.text }}>Add photos</Text>
        <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 8 }}>Up to {LIMITS.maxPhotos} photos</Text>
        <Pressable
          onPress={addPhotos}
          style={{ borderWidth: 1.5, borderStyle: "dashed", borderColor: colors.primary, borderRadius: 12, height: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", marginBottom: 10 }}
        >
          <Ionicons name="cloud-upload-outline" size={18} color={colors.text} style={{ marginRight: 8 }} />
          <Text style={{ color: colors.text }}>Upload photos ({photos.length}/{LIMITS.maxPhotos})</Text>
        </Pressable>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 12 }}>
          {photos.map((uri) => (
            <Pressable key={uri} onPress={() => setPhotos((p) => p.filter((x) => x !== uri))} style={{ marginRight: 8, marginBottom: 8 }}>
              <Image source={{ uri }} style={{ width: 70, height: 70, borderRadius: 10 }} />
              <Text style={{ position: "absolute", top: 1, right: 6, color: "#fff", fontWeight: "800" }}>×</Text>
            </Pressable>
          ))}
        </View>

        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Service Mode</Text>
        {SERVICE_MODES.map((m) => (
          <RadioCard
            key={m.id}
            label={m.id === "drop_off" ? "I will drop it at the workshop" : "Technician visits me"}
            selected={serviceMode === m.id}
            onPress={() => setServiceMode(m.id)}
          />
        ))}
        <ErrorText>{errors.serviceMode}</ErrorText>

        <View style={{ height: 14 }} />
        <Text style={{ fontWeight: "600", color: colors.text, marginBottom: 8 }}>Area</Text>
        <Field value={area} onChangeText={setArea} placeholder="e.g. Ajah, Lagos" error={errors.area} />

        <Button title="Continue" onPress={next} />
      </ScrollView>
    </Screen>
  );
}
