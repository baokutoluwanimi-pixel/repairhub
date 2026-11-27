import { Button, colors } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { Text, View } from "react-native";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>{user?.name}</Text>
      <Text style={{ color: colors.muted, marginTop: 4 }}>{user?.email}</Text>
      <Text style={{ color: colors.muted, marginBottom: 24 }}>{user?.phone} · {user?.role}</Text>
      <Button title="Sign out" variant="outline" onPress={signOut} />
    </View>
  );
}
