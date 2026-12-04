import { Button, Screen, colors } from "@/components/ui";
import { Ionicons } from "@expo/vector-icons";
import { Href, useLocalSearchParams, useRouter } from "expo-router";
import { Text, View } from "react-native";

export default function RequestSent() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();

  return (
    <Screen>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 28 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.soft, alignItems: "center", justifyContent: "center", marginBottom: 24 }}>
          <Ionicons name="checkmark-circle" size={64} color={colors.primary} />
        </View>
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text }}>Request sent</Text>
        <Text style={{ color: colors.muted, textAlign: "center", marginTop: 8, marginBottom: 32, lineHeight: 21 }}>
          Your technician has been told. You'll get a notification at each step of the repair.
        </Text>
        <View style={{ width: "100%" }}>
          <Button title="Track progress" onPress={() => router.replace(`/progress/${jobId}` as Href)} />
          <Button title="Go to dashboard" variant="outline" onPress={() => router.replace("/" as Href)} />
        </View>
      </View>
    </Screen>
  );
}
