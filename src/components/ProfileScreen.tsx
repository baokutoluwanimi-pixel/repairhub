import { Button, Card, Screen, colors } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { Text, View } from "react-native";

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  return (
    <Screen>
      <View style={{ padding: 20 }}>
        <Text style={{ fontSize: 24, fontWeight: "700", color: colors.text, marginBottom: 16 }}>Profile</Text>
        <Card style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.text }}>{user?.name}</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>{user?.email}</Text>
          <Text style={{ color: colors.muted }}>{user?.phone} · {user?.role}</Text>
        </Card>
        <Button title="Sign out" variant="outline" onPress={signOut} />
      </View>
    </Screen>
  );
}
