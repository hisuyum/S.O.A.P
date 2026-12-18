import { Ionicons } from "@expo/vector-icons";
import { ComponentProps, ReactNode } from "react";
import {
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const c = {
  bg: "#0F1013",
  card: "#1A1B20",
  border: "#2A2C33",
  skeleton: "#2A2C33",
  text: "#ECEDEF",
  muted: "#8E9099",
  gold: "#E2B659",
  onGold: "#15130D",
};

type IconName = ComponentProps<typeof Ionicons>["name"];

const tabs: { label: string; icon: IconName }[] = [
  { label: "Home", icon: "home-outline" },
  { label: "Journal", icon: "book-outline" },
  { label: "New", icon: "add-circle-outline" },
  { label: "Verses", icon: "bookmark-outline" },
  { label: "Me", icon: "person-outline" },
];

function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}

function Button({
  label,
  onPress,
  primary,
  icon,
  flex,
}: {
  label: string;
  onPress?: () => void;
  primary?: boolean;
  icon?: IconName;
  flex?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        primary ? s.primary : s.secondary,
        flex ? { flex } : null,
        pressed && { opacity: 0.7 },
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={c.onGold} />}
      <Text style={[s.buttonText, primary && { color: c.onGold }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={s.row}>
          <View>
            <Text style={s.greeting}>Good morning</Text>
            <Text style={s.name}>Marc</Text>
          </View>
          <View style={s.streak}>
            <Text style={s.streakText}>Streak · 5 days</Text>
          </View>
        </View>

        <Card>
          <View style={s.row}>
            <Text style={s.label}>VERSE OF THE DAY</Text>
            <Text style={s.label}>Nov 28</Text>
          </View>
          <View style={s.row}>
            <Text style={s.label}>
              The Lord is my shepherd, I lack nothing. He makes me lie down in
              green pastures, he leads me beside quiet waters, he refreshes my
              soul. He guides me along the right paths for his name’s sake.
            </Text>
          </View>
          <Text style={[s.label, { marginTop: 14 }]}>Psalm 23:1–3 · NIV</Text>
          <View style={s.actions}>
            <Button label="Write SOAP" primary flex={1} />
            <Button
              label="Share"
              onPress={() => Share.share({ message: "Psalm 23:1–3 (NIV)" })}
            />
            <Button label="Save" />
          </View>
        </Card>

        <Card>
          <Text style={s.label}>TODAY’S DEVOTION · ABOUT 10 MIN</Text>
          <Text style={s.title}>Write your own SOAP</Text>
          <View style={s.circles}>
            {["S", "O", "A", "P"].map((letter) => (
              <View key={letter} style={s.circle}>
                <Text style={s.circleText}>{letter}</Text>
              </View>
            ))}
          </View>
          <Text style={[s.label, { marginVertical: 12 }]}>
            Scripture · Observation · Application · Prayer
          </Text>
          <Button
            label="Start new devotion"
            icon="add-circle-outline"
            primary
          />
        </Card>

        <Card>
          <View style={s.row}>
            <Text style={s.cardHeading}>Continue draft</Text>
            <Text style={s.label}>Step 2 of 4</Text>
          </View>
          <Text style={[s.label, { marginTop: 10 }]}>
            Philippians 4:6–7 · Observation
          </Text>
          <View style={s.progress}>
            {[0, 1, 2, 3].map((i) => (
              <View
                key={i}
                style={[s.step, i < 2 && { backgroundColor: c.gold }]}
              />
            ))}
          </View>
        </Card>

        <Text style={s.label}>RECENT</Text>
        <Pressable style={[s.card, s.row]}>
          <View>
            <Text style={s.cardHeading}>John 15:5</Text>
            <Text style={[s.label, { marginTop: 4 }]}>
              Nov 26 · S O A P complete
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={c.muted} />
        </Pressable>
      </ScrollView>

      <View style={[s.tabBar, { bottom: insets.bottom + 12 }]}>
        {tabs.map((tab, i) => {
          const color = i === 0 ? c.gold : c.muted;
          return (
            <Pressable key={tab.label} style={s.tab} accessibilityRole="tab">
              <Ionicons name={tab.icon} size={22} color={color} />
              <Text style={[s.tabLabel, { color }]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 20, gap: 15 },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: { color: c.muted, fontSize: 13 },
  name: { color: c.text, fontSize: 24, fontWeight: "700", marginTop: 2 },
  streak: {
    borderWidth: 1,
    borderColor: c.gold,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  streakText: { color: c.gold, fontSize: 12 },
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 14,
  },
  label: { color: c.muted, fontSize: 11.5 },
  bar: { height: 8, borderRadius: 4, backgroundColor: c.skeleton },
  actions: { flexDirection: "row", gap: 11, marginTop: 12 },
  button: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: c.gold },
  secondary: { borderWidth: 1, borderColor: c.border },
  buttonText: { color: c.text, fontSize: 14, fontWeight: "500" },
  title: { color: c.text, fontSize: 21, fontWeight: "700", marginTop: 14 },
  circles: { flexDirection: "row", gap: 9, marginTop: 12 },
  circle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  circleText: { color: c.muted, fontSize: 15, fontWeight: "600" },
  cardHeading: { color: c.text, fontSize: 14, fontWeight: "700" },
  progress: { flexDirection: "row", gap: 6, marginTop: 14 },
  step: { flex: 1, height: 4, borderRadius: 2, backgroundColor: c.skeleton },
  tabBar: {
    position: "absolute",
    left: 20,
    right: 20,
    flexDirection: "row",
    paddingVertical: 12,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    elevation: 8,
  },
  tab: { flex: 1, alignItems: "center", gap: 5 },
  tabLabel: { fontSize: 10 },
});
