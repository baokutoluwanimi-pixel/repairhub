import { Card, Screen, TAB_SPACE, colors } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { Ionicons } from "@expo/vector-icons";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";

// Set this to your support email or phone link, e.g. "mailto:help@yourdomain.com". Empty = shows a notice.
const SUPPORT_LINK = "";

const initials = (name?: string) =>
  (name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

const H = { fontWeight: "600", color: colors.text, marginTop: 20, marginBottom: 10 } as const;

export default function Profile() {
  const { user, signOut } = useAuth();

  const confirmLogout = () =>
    Alert.alert("Log out?", "You'll need to sign in again to see your repairs.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: () => signOut() },
    ]);

  const contactSupport = () => {
    if (!SUPPORT_LINK) {
      Alert.alert("Contact support", "Support contact details aren't set up yet.");
      return;
    }
    Linking.openURL(SUPPORT_LINK).catch(() => Alert.alert("Couldn't open that", "Please try again."));
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: TAB_SPACE + 20 }}>
        <Text style={{ fontSize: 20, fontWeight: "700", color: colors.text, textAlign: "center", marginBottom: 16 }}>Profile</Text>

        <Card style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontWeight: "700", fontSize: 18 }}>{initials(user?.name)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "700", color: colors.text, fontSize: 16 }}>{user?.name}</Text>
            <Text style={{ color: colors.muted, marginTop: 2 }}>{user?.email}</Text>
            <Text style={{ color: colors.muted }}>
              {user?.phone ? `${user.phone} · ` : ""}Customer
            </Text>
          </View>
        </Card>

        <Text style={H}>Account details</Text>
        <Card style={{ marginBottom: 10 }}>
          <Text style={{ fontWeight: "600", color: colors.text }}>Mobile number</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{user?.phone || "Not added"}</Text>
        </Card>
        <Card>
          <Text style={{ fontWeight: "600", color: colors.text }}>Email address</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{user?.email}</Text>
        </Card>

        <Text style={H}>Support</Text>
        <Pressable onPress={contactSupport}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Ionicons name="headset-outline" size={22} color={colors.text} />
            <Text style={{ flex: 1, color: colors.text, fontWeight: "500" }}>Contact support</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Card>
        </Pressable>

        <Pressable onPress={confirmLogout} style={{ marginTop: 20 }}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: colors.danger }}>
            <Ionicons name="log-out-outline" size={22} color={colors.danger} />
            <Text style={{ flex: 1, color: colors.danger, fontWeight: "600" }}>Log out</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.danger} />
          </Card>
        </Pressable>
      </ScrollView>
    </Screen>
  );
}
