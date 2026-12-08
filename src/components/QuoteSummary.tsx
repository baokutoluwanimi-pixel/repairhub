import { colors, money } from "@/components/ui";
import { PartLine, Quote } from "@/types";
import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

const GRADE = { original: "Original", compatible: "Compatible", used: "Used" } as const;

// "Original Screen" - avoids repeating the grade when the part name already starts with it.
export function partLabel(p: PartLine) {
  const g = GRADE[p.grade];
  return p.name.toLowerCase().startsWith(g.toLowerCase()) ? p.name : `${g} ${p.name}`;
}

// Small blue "Verified" badge, as in the Figma quote cards.
export function TechBadge({ verified }: { verified: boolean }) {
  return (
    <View
      style={{
        flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12,
        backgroundColor: verified ? colors.soft : "#E6E8F0", borderWidth: 1, borderColor: verified ? "#B9C6F2" : colors.border,
      }}
    >
      {verified ? <Ionicons name="checkmark-circle" size={12} color={colors.primaryDark} style={{ marginRight: 3 }} /> : null}
      <Text style={{ fontSize: 11, fontWeight: "600", color: verified ? colors.primaryDark : colors.muted }}>
        {verified ? "Verified" : "Not verified"}
      </Text>
    </View>
  );
}

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", marginBottom: 6 }}>
      <Ionicons name={icon} size={13} color={colors.primary} style={{ marginRight: 5 }} />
      <Text style={{ fontSize: 12, color: colors.muted }}>{text}</Text>
    </View>
  );
}

// The quote header used on Compare quotes and Quote details: technician + price,
// itemised lines on the left, duration / warranty / jobs on the right.
export default function QuoteSummary({ quote }: { quote: Quote }) {
  const t = quote.technician;
  const d = quote.durationDays;
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 8 }}>
          <Text numberOfLines={1} style={{ fontWeight: "700", fontSize: 15, color: colors.text, flexShrink: 1, marginRight: 8 }}>
            {t.name}
          </Text>
          <TechBadge verified={t.identityVerified} />
        </View>
        <Text style={{ fontWeight: "800", fontSize: 18, color: colors.text }}>{money(quote.total)}</Text>
      </View>

      <View style={{ flexDirection: "row", marginTop: 12 }}>
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={line}>· Diagnosis {money(quote.diagnosisFee)}</Text>
          <Text style={line}>· Labour {money(quote.labour)}</Text>
          {quote.parts.map((p, i) => (
            <Text key={i} style={line}>· {partLabel(p)} {money(p.cost)}</Text>
          ))}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Meta icon="time-outline" text={`Ready in ${d} day${d > 1 ? "s" : ""}`} />
          <Meta icon="shield-checkmark-outline" text={`${quote.warrantyDays}-day warranty`} />
          <Meta icon="briefcase-outline" text={t.completedJobs > 0 ? `${t.completedJobs} completed jobs` : "New on RepairHub"} />
        </View>
      </View>
    </View>
  );
}

const line = { fontSize: 12, color: colors.muted, marginBottom: 4 } as const;
