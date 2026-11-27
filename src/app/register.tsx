import { Button, Chip, ErrorText, Field, colors } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Role } from "@/types";
import { Link } from "expo-router";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

export default function Register() {
  const { signUp } = useAuth();
  const [role, setRole] = useState<Role>("customer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  async function submit() {
    const f: Record<string, string> = {};
    if (!name.trim()) f.name = "Enter your name";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) f.email = "Enter a valid email";
    if (phone.replace(/\D/g, "").length < 10) f.phone = "Enter a valid phone number";
    if (password.length < 8) f.password = "Use at least 8 characters";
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
      } else setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 24, paddingTop: 60 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize: 26, fontWeight: "800" }}>Create account</Text>
      <Text style={{ color: colors.muted, marginBottom: 20 }}>I am a…</Text>
      <View style={{ flexDirection: "row", marginBottom: 12 }}>
        <Chip label="Customer" selected={role === "customer"} onPress={() => setRole("customer")} />
        <Chip label="Technician" selected={role === "technician"} onPress={() => setRole("technician")} />
      </View>
      <Field label="Full name" value={name} onChangeText={setName} error={fields.name} />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" error={fields.email} />
      <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={fields.phone} />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry error={fields.password} />
      <ErrorText>{error}</ErrorText>
      <Button title="Sign up" onPress={submit} loading={loading} />
      <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 14 }}>
        <Text style={{ color: colors.muted }}>Already have an account? </Text>
        <Link href="/login" style={{ color: colors.primaryDark, fontWeight: "700" }}>Sign in</Link>
      </View>
    </ScrollView>
  );
}
