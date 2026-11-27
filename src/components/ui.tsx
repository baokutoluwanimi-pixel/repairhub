import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

export const colors = {
  primary: "#FF9E4A",
  primaryDark: "#B85F10",
  text: "#1B1B1B",
  muted: "#6B6B6B",
  border: "#E5E5E5",
  bg: "#FFFFFF",
  soft: "#FFF3E8",
  danger: "#D64545",
  ok: "#2E9E5B",
};

export const money = (n: number) => `₦${n.toLocaleString("en-NG")}`;

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = "primary",
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "outline";
}) {
  const outline = variant === "outline";
  const off = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={[s.btn, outline ? s.btnOutline : s.btnPrimary, off && { opacity: 0.6 }]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? colors.text : "#fff"} />
      ) : (
        <Text style={[s.btnText, outline && { color: colors.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label: string; error?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        placeholderTextColor="#A0A0A0"
        {...props}
        style={[s.input, error ? { borderColor: colors.danger } : null, props.multiline && { height: 100, textAlignVertical: "top" }]}
      />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, selected && s.chipOn]}>
      <Text style={[s.chipText, selected && { color: "#fff" }]}>{label}</Text>
    </Pressable>
  );
}

export function Screen({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>;
}

export function ErrorText({ children }: { children?: string | null }) {
  return children ? <Text style={s.error}>{children}</Text> : null;
}

const s = StyleSheet.create({
  btn: { height: 50, borderRadius: 10, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  btnPrimary: { backgroundColor: colors.primary },
  btnOutline: { borderWidth: 1, borderColor: colors.border, backgroundColor: "#fff" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  label: { fontSize: 13, fontWeight: "600", color: colors.text, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, height: 48, fontSize: 15, color: colors.text, backgroundColor: "#FAFAFA" },
  error: { color: colors.danger, fontSize: 12, marginTop: 4 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: 8, marginBottom: 8 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, color: colors.text },
});
