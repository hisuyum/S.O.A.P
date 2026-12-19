import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const c = {
  bg: "#0F1013",
  card: "#1A1B20",
  border: "#2A2C33",
  text: "#ECEDEF",
  muted: "#8E9099",
  gold: "#E2B659",
  onGold: "#15130D",
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const ACTIVE_DAYS = 5; // placeholder until streaks are tracked
const THEMES = ["Dark", "Light", "System"] as const;
type Theme = (typeof THEMES)[number];

type Prefs = { daily: boolean; verse: boolean; prompts: boolean };

type Props = {
  name: string;
  onExport?: () => void;
  onAccount?: () => void;
};

function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}

function CheckRow({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={s.checkRow}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <Text style={s.rowText}>{label}</Text>
      <View style={[s.box, checked && s.boxChecked]}>
        {checked && <Ionicons name="checkmark" size={16} color={c.onGold} />}
      </View>
    </Pressable>
  );
}

function NavRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [s.card, s.navRow, pressed && { opacity: 0.7 }]}
    >
      <Text style={s.rowText}>{label}</Text>
      {value ? (
        <Text style={s.value}>{value}</Text>
      ) : (
        <Ionicons name="chevron-forward" size={18} color={c.muted} />
      )}
    </Pressable>
  );
}

export default function ProfileScreen({ name, onExport, onAccount }: Props) {
  const insets = useSafeAreaInsets();
  const [theme, setTheme] = useState<Theme>("Dark");
  const [prefs, setPrefs] = useState<Prefs>({
    daily: true,
    verse: true,
    prompts: true,
  });
  const toggle = (key: keyof Prefs) =>
    setPrefs((p) => ({ ...p, [key]: !p[key] }));

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.header}>
          <Pressable style={s.photo} accessibilityLabel="Change photo">
            <Text style={s.photoText}>Photo</Text>
          </Pressable>
          <View>
            <Text style={s.name}>{name}</Text>
            <Text style={s.streak}>Streak · 5 days</Text>
          </View>
        </View>

        <Card>
          <Text style={s.label}>THIS WEEK</Text>
          <View style={s.week}>
            {DAYS.map((day, i) => {
              const active = i < ACTIVE_DAYS;
              return (
                <View key={i} style={[s.day, active && s.dayActive]}>
                  <Text style={[s.dayText, active && { color: c.gold }]}>
                    {day}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        <Card>
          <Text style={s.label}>APPEARANCE</Text>
          <View style={s.themes}>
            {THEMES.map((option) => {
              const selected = option === theme;
              return (
                <Pressable
                  key={option}
                  onPress={() => setTheme(option)}
                  style={[s.pill, selected && s.pillSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[s.pillText, selected && { color: c.gold }]}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card>
          <CheckRow
            label="Daily SOAP reminder · 6:30 AM"
            checked={prefs.daily}
            onPress={() => toggle("daily")}
          />
          <CheckRow
            label="Verse of the day · 6:00 AM"
            checked={prefs.verse}
            onPress={() => toggle("verse")}
          />
          <CheckRow
            label="Show guiding prompts"
            checked={prefs.prompts}
            onPress={() => toggle("prompts")}
          />
        </Card>

        <NavRow label="Bible translation" value="NIV" />
        <NavRow label="Export my journal" onPress={onExport ?? (() => {})} />
        <NavRow label="Account and backup" onPress={onAccount ?? (() => {})} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 20, gap: 15 },
  header: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 4 },
  photo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  photoText: { color: c.muted, fontSize: 12.5 },
  name: { color: c.text, fontSize: 22, fontWeight: "700" },
  streak: { color: c.muted, fontSize: 12.5, marginTop: 4 },
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 14,
  },
  label: { color: c.muted, fontSize: 11.5 },
  week: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  day: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  dayActive: { borderColor: c.gold },
  dayText: { color: c.muted, fontSize: 12.5 },
  themes: { flexDirection: "row", gap: 11, marginTop: 14 },
  pill: {
    flex: 1,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pillSelected: { borderColor: c.gold },
  pillText: { color: c.text, fontSize: 13 },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  rowText: { color: c.text, fontSize: 14 },
  box: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  boxChecked: { backgroundColor: c.gold, borderColor: c.gold },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 54,
    paddingVertical: 0,
  },
  value: { color: c.muted, fontSize: 13 },
});
