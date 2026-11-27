import { colors } from "@/components/ui";
import { mockRequest } from "@/mockData";
import { Href, useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

// Temporary: shows the one mock request so you can reach the quote comparison.
// Replace with a real list (api.getMyRequests) once the endpoint exists.
export default function Requests() {
  const router = useRouter();
  return (
    <View style={{ padding: 20 }}>
      <Pressable
        onPress={() => router.push(`/quotes/${mockRequest.id}` as Href)}
        style={{ padding: 16, borderRadius: 12, borderWidth: 1, borderColor: colors.border }}
      >
        <Text style={{ fontWeight: "700", fontSize: 16 }}>{mockRequest.brand} {mockRequest.model}</Text>
        <Text style={{ color: colors.muted, marginTop: 2 }}>{mockRequest.description}</Text>
        <Text style={{ color: colors.primaryDark, marginTop: 8, fontWeight: "600" }}>
          {mockRequest.quoteCount} quotes · tap to compare
        </Text>
      </Pressable>
    </View>
  );
}
