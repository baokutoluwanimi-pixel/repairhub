import { Button, Screen, colors } from "@/components/ui";
import { Href, Link, useRouter } from "expo-router";
import { Text, View } from "react-native";

// The Figma landing screen has a photo collage. Add it later as an <Image> above the title.
export default function Welcome() {
  const router = useRouter();
  return (
    <Screen style={{ backgroundColor: "#E3E8FB" }}>
      <View style={{ flex: 1, padding: 24 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", marginRight: 8 }}>
              <Text style={{ color: "#fff", fontWeight: "800" }}>R</Text>
            </View>
            <Text style={{ fontSize: 17, fontWeight: "600", color: colors.text }}>RepairHub</Text>
          </View>
          <Link href="/login" style={{ color: colors.primaryDark, textDecorationLine: "underline" }}>Sign In</Link>
        </View>

        <View style={{ flex: 1, justifyContent: "center" }}>
          <Text style={{ fontSize: 30, fontWeight: "800", color: colors.text, textAlign: "center" }}>
            Fast, reliable repairs at your doorstep.
          </Text>
          <Text style={{ color: colors.muted, textAlign: "center", marginTop: 10 }}>
            Compare itemised quotes from verified technicians, then track your repair and keep the warranty record.
          </Text>
        </View>

        <Button title="I need a repair" onPress={() => router.push({ pathname: "/register", params: { role: "customer" } } as unknown as Href)} />
        <Button title="Join as a technician" variant="outline" onPress={() => router.push({ pathname: "/register", params: { role: "technician" } } as unknown as Href)} />
      </View>
    </Screen>
  );
}
