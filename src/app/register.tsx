import { Button, Checkbox, ErrorText, Field, PasswordField, Screen, colors } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Role } from "@/types";
import { Link, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

export default function Register() {
  const { signUp } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  const role: Role = params.role === "technician" ? "technician" : "customer";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit() {
    const f: Record<string, string> = {};
    if (!name.trim()) f.name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) f.email = "Enter a valid email address";
    if (phone.replace(/\D/g, "").length < 10) f.phone = "Enter a valid mobile number";
    if (password.length < 8) f.password = "Use at least 8 characters";
    if (!agreed) f.agreed = "Please accept the Terms of Service and Privacy Policy";
    setFields(f);
    if (Object.keys(f).length) return;

    setError(null);
    setLoading(true);
    try {
      await signUp({ name: name.trim(), email, phone, password, role });
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        if (e.fields) setFields(e.fields); // field-level errors from the server
      } else setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: "800", color: colors.text }}>
          {role === "technician" ? "Create technician account" : "Create customer account"}
        </Text>
        <Text style={{ color: colors.muted, marginBottom: 24 }}>
          {role === "technician"
            ? "Join RepairHub and get repair requests in your area."
            : "Join RepairHub and get trusted repair services near you."}
        </Text>
        <Field label="Full Name" value={name} onChangeText={setName} error={fields.name} />
        <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" error={fields.email} />
        <Field label="Mobile Number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={fields.phone} />
        <PasswordField label="Create Password" value={password} onChangeText={setPassword} error={fields.password} />
        <Text style={{ color: colors.muted, fontSize: 12, marginTop: -8, marginBottom: 14 }}>At least 8 characters.</Text>
        <Checkbox checked={agreed} onToggle={() => setAgreed((v) => !v)}>
          <Text style={{ fontSize: 13, color: colors.text }}>I agree to the Terms of Service and Privacy Policy</Text>
        </Checkbox>
        <ErrorText>{fields.agreed}</ErrorText>
        <ErrorText>{error}</ErrorText>
        <Button title="Create Account" onPress={submit} loading={loading} />
        <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 14 }}>
          <Text style={{ color: colors.muted }}>Already have an account? </Text>
          <Link href="/login" style={{ color: colors.primaryDark, textDecorationLine: "underline" }}>Sign In</Link>
        </View>
      </ScrollView>
    </Screen>
  );
}
