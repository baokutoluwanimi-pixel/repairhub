import { Button, colors } from "@/components/ui";
import { LIMITS } from "@/config";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Alert, Image, Pressable, Text, View } from "react-native";

// Take a photo or choose from the gallery. Photos are compressed on the phone (quality 0.6), max 5 per form, 5MB each.
export default function PhotoPicker({
  photos, onChange, label = "Photos", required,
}: {
  photos: string[]; onChange: (next: string[]) => void; label?: string; required?: boolean;
}) {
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
    onChange([...photos, ...ok.map((a) => a.uri)].slice(0, LIMITS.maxPhotos));
  }

  return (
    <View>
      <Text style={{ fontWeight: "500", color: colors.text, fontSize: 13, marginBottom: 8 }}>
        {label} ({required ? "at least 1" : "optional"}, up to {LIMITS.maxPhotos})
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {photos.map((uri) => (
          <View key={uri} style={{ marginRight: 8, marginBottom: 8 }}>
            <Image source={{ uri }} style={{ width: 84, height: 84, borderRadius: 12 }} />
            <Pressable
              onPress={() => onChange(photos.filter((x) => x !== uri))}
              hitSlop={8}
              style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.danger, alignItems: "center", justifyContent: "center" }}
            >
              <Ionicons name="close" size={14} color="#fff" />
            </Pressable>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row" }}>
        <View style={{ flex: 1, marginRight: 6 }}>
          <Button title="Take photo" variant="outline" onPress={() => pick(true)} />
        </View>
        <View style={{ flex: 1, marginLeft: 6 }}>
          <Button title="From gallery" variant="outline" onPress={() => pick(false)} />
        </View>
      </View>
    </View>
  );
}
