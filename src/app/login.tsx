import { Button, ErrorText, Field, colors } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { Link } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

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
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 30, fontWeight: "800", color: colors.primary }}>RepairHub</Text>
        <Text style={{ color: colors.muted, marginBottom: 28 }}>Find trusted technicians for your repair needs</Text>
        <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password" />
        <ErrorText>{error}</ErrorText>
        <Button title="Sign in" onPress={submit} loading={loading} />
        <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 14 }}>
          <Text style={{ color: colors.muted }}>No account? </Text>
          <Link href="/register" style={{ color: colors.primaryDark, fontWeight: "700" }}>Sign up</Link>
        </View>
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: "center", marginTop: 24 }}>
          Demo mode: any email and password works. Start the email with "tech" to sign in as a technician.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
