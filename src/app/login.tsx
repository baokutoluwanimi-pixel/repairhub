import { Button, ErrorText, Field, PasswordField, Screen, colors } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { Link } from "expo-router";
import { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

export default function Login() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
          <Text style={{ fontSize: 26, fontWeight: "800", color: colors.text }}>Welcome back.</Text>
          <Text style={{ color: colors.muted, marginBottom: 24 }}>Sign in with the same account you use in the app.</Text>
          <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <PasswordField label="Password" value={password} onChangeText={setPassword} />
          <Text
            onPress={() => Alert.alert("Password reset", "Password reset isn't available yet.")}
            style={{ color: colors.muted, textAlign: "right", fontSize: 13, marginBottom: 14 }}
          >
            Forgot password?
          </Text>
          <ErrorText>{error}</ErrorText>
          <Button title="Sign In" onPress={submit} loading={loading} />
          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 14 }}>
            <Text style={{ color: colors.muted }}>New to RepairHub? </Text>
            <Link href="/register" style={{ color: colors.primaryDark, textDecorationLine: "underline" }}>Create an account</Link>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 28 }}>
            Demo mode: any email and password works. Start the email with "tech" to sign in as a technician.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
