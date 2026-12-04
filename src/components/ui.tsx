import { Ionicons } from "@expo/vector-icons";
import { Href, useRouter } from "expo-router";
import { ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// Colours sampled from the Figma screens (approximate). Check exact hex values in Figma and edit here only.
export const colors = {
  primary: "#1444EC",
  primaryDark: "#0F32B8", // used for accent text and links
  text: "#0F1530",
  muted: "#5F6578",
  border: "#DDE1EE",
  bg: "#EBEEF7",
  card: "#FFFFFF",
  soft: "#DCE3FA", // selected / pale blue
  danger: "#D64545",
  dangerSoft: "#F8DDE2",
  ok: "#2E9E5B",
  warn: "#E8A20C",
};

export const money = (n: number) => `₦${n.toLocaleString("en-NG")}`;

// Bottom space so content is not hidden behind the floating tab bar.
export const TAB_SPACE = 110;

export function Screen({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const insets = useSafeAreaInsets();
  return <View style={[{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }, style]}>{children}</View>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const fmtDate = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};
export const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${fmtDate(iso)}, ${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
};
export const daysLeft = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);

export const timeAgo = (iso: string) => {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.floor(m / 60)}h ago`;
  return `${Math.floor(m / 1440)}d ago`;
};

export function Header({ title, onBack }: { title: string; onBack?: () => void }) {
  const router = useRouter();
  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/" as Href));
  return (
    <View style={s.header}>
      <Pressable onPress={onBack ?? goBack} hitSlop={14}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </Pressable>
      <Text style={s.headerTitle}>{title}</Text>
      <View style={{ width: 22 }} />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Button({
  title, onPress, loading, disabled, variant = "primary",
}: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean; variant?: "primary" | "outline";
}) {
  const outline = variant === "outline";
  const off = disabled || loading;
  return (
    <Pressable onPress={onPress} disabled={off} style={[s.btn, outline ? s.btnOutline : s.btnPrimary, off && { opacity: 0.6 }]}>
      {loading ? (
        <ActivityIndicator color={outline ? colors.primary : "#fff"} />
      ) : (
        <Text style={[s.btnText, outline && { color: colors.primary }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, error, ...props }: TextInputProps & { label?: string; error?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor="#9AA0B5"
        {...props}
        style={[s.input, error ? { borderColor: colors.danger } : null, props.multiline && { height: 110, textAlignVertical: "top", paddingTop: 12 }, props.style]}
      />
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function PasswordField({ label, error, ...props }: TextInputProps & { label?: string; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View>
        <TextInput
          placeholderTextColor="#9AA0B5"
          {...props}
          secureTextEntry={!show}
          style={[s.input, { paddingRight: 44 }, error ? { borderColor: colors.danger } : null]}
        />
        <Pressable onPress={() => setShow((v) => !v)} style={s.eye} hitSlop={10}>
          <Ionicons name={show ? "eye-off-outline" : "eye-outline"} size={20} color={colors.muted} />
        </Pressable>
      </View>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

export function RadioCard({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.radio, selected && s.radioOn]}>
      <View style={[s.dot, selected && s.dotOn]}>{selected ? <View style={s.dotInner} /> : null}</View>
      <Text style={{ color: colors.text, fontSize: 15 }}>{label}</Text>
    </Pressable>
  );
}

export function Checkbox({ checked, onToggle, children }: { checked: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <Pressable onPress={onToggle} style={{ flexDirection: "row", alignItems: "center", marginBottom: 14 }}>
      <View style={[s.box, checked && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
        {checked ? <Ionicons name="checkmark" size={14} color="#fff" /> : null}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

// Kept for the technician screens that already use it.
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, selected && s.chipOn]}>
      <Text style={[s.chipText, selected && { color: "#fff" }]}>{label}</Text>
    </Pressable>
  );
}

export function ErrorText({ children }: { children?: string | null }) {
  return children ? <Text style={s.error}>{children}</Text> : null;
}

const PILL = {
  info: { bg: colors.soft, fg: colors.primaryDark },
  ok: { bg: "#DDF3E6", fg: colors.ok },
  warn: { bg: "#FBEFD0", fg: "#9A6B00" },
  danger: { bg: colors.dangerSoft, fg: colors.danger },
  muted: { bg: "#E6E8F0", fg: colors.muted },
} as const;

export function Pill({ label, tone = "info" }: { label: string; tone?: keyof typeof PILL }) {
  const t = PILL[tone];
  return (
    <View style={{ backgroundColor: t.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, alignSelf: "flex-start" }}>
      <Text style={{ color: t.fg, fontSize: 12, fontWeight: "600" }}>{label}</Text>
    </View>
  );
}

export function VerifiedPill({ verified }: { verified: boolean }) {
  if (!verified) return <Pill label="Not verified" tone="muted" />;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: PILL.ok.bg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, alignSelf: "flex-start" }}>
      <Ionicons name="checkmark-circle" size={13} color={PILL.ok.fg} />
      <Text style={{ color: PILL.ok.fg, fontSize: 12, fontWeight: "600", marginLeft: 4 }}>Verified</Text>
    </View>
  );
}

// One line of a price breakdown. `bold` is used for totals.
export function PriceRow({ label, value, bold, note }: { label: string; value: string; bold?: boolean; note?: string }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 5 }}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: colors.text, fontWeight: bold ? "700" : "400", fontSize: bold ? 16 : 14 }}>{label}</Text>
        {note ? <Text style={{ color: colors.muted, fontSize: 12 }}>{note}</Text> : null}
      </View>
      <Text style={{ color: bold ? colors.primaryDark : colors.text, fontWeight: bold ? "800" : "500", fontSize: bold ? 16 : 14 }}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 14 },
  headerTitle: { fontSize: 16, fontWeight: "600", color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: 14, padding: 16, shadowColor: "#1B2A6B", shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 },
  btn: { height: 50, borderRadius: 12, alignItems: "center", justifyContent: "center", marginVertical: 6 },
  btnPrimary: { backgroundColor: colors.primary },
  btnOutline: { borderWidth: 1, borderColor: colors.primary, backgroundColor: colors.card },
  btnText: { color: "#fff", fontWeight: "600", fontSize: 16 },
  label: { fontSize: 13, fontWeight: "500", color: colors.text, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, height: 52, fontSize: 15, color: colors.text, backgroundColor: colors.card },
  eye: { position: "absolute", right: 14, top: 16 },
  error: { color: colors.danger, fontSize: 12, marginTop: 4 },
  radio: { flexDirection: "row", alignItems: "center", backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 14, height: 50, marginBottom: 8, borderWidth: 1, borderColor: "transparent" },
  radioOn: { backgroundColor: colors.soft, borderColor: colors.primary },
  dot: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: colors.muted, marginRight: 12, alignItems: "center", justifyContent: "center" },
  dotOn: { borderColor: colors.primary },
  dotInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  box: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: colors.muted, marginRight: 10, alignItems: "center", justifyContent: "center", backgroundColor: colors.card },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 20, borderWidth: 1, borderColor: colors.border, marginRight: 8, marginBottom: 8, backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, color: colors.text },
});
