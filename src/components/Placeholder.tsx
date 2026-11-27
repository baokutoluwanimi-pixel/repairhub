import { colors } from "@/components/ui";
import { Text, View } from "react-native";

export default function Placeholder({ title, note }: { title: string; note?: string }) {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
      <Text style={{ fontSize: 18, fontWeight: "700" }}>{title}</Text>
      <Text style={{ color: colors.muted, marginTop: 6, textAlign: "center" }}>{note ?? "Coming soon"}</Text>
    </View>
  );
}
