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
import { useGreeting } from "./useGreeting";
import { useVerseOfTheDay } from "./useVerseOfTheDay";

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

type HomeProps = {
  name: string;
  streak: number;
  streakLoaded: boolean;
};

export default function HomeScreen({ name, streak, streakLoaded }: HomeProps) {
  const insets = useSafeAreaInsets();
  const greeting = useGreeting();
  const votd = useVerseOfTheDay();

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={s.row}>
          <View style={s.headerInfo}>
            <Text style={s.greeting}>{greeting}</Text>
            <Text style={s.name}>{name}</Text>
          </View>

          {streakLoaded && (
            <View style={s.streak}>
              <Text style={s.streakText}>
                Streak · {streak} {streak === 1 ? "day" : "days"}
              </Text>
            </View>
          )}
        </View>

        {/* VERSE OF THE DAY */}
        <Card>
          <View style={s.row}>
            <Text style={s.label}>VERSE OF THE DAY</Text>
            <Text style={s.label}>{votd.dateLabel}</Text>
          </View>

          <View style={s.row}>
            <Text style={s.label}>{votd.verse.text}</Text>
          </View>

          <Text style={[s.label, { marginTop: 14 }]}>
            {votd.verse.ref} · {votd.version}
          </Text>

          <View style={s.actions}>
            <Button label="Write SOAP" primary flex={1} />

            <Button
              label="Share"
              onPress={() =>
                Share.share({
                  message: `${votd.verse.text} — ${votd.verse.ref} (${votd.version})`,
                })
              }
            />

            <Button label="Save" />
          </View>
        </Card>

        {/* TODAY'S DEVOTION */}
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

        {/* CONTINUE DRAFT */}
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

        {/* RECENT */}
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
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: c.bg,
  },

  content: {
    padding: 20,
    gap: 15,
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  // HEADER NAME WRAPPING
  headerInfo: {
    flex: 1,
    minWidth: 0,
    marginRight: 12,
  },

  greeting: {
    color: c.muted,
    fontSize: 13,
  },

  name: {
    color: c.text,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 2,
    flexWrap: "wrap",
  },

  streak: {
    borderWidth: 1,
    borderColor: c.gold,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexShrink: 0,
  },

  streakText: {
    color: c.gold,
    fontSize: 12,
  },

  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 14,
  },

  label: {
    color: c.muted,
    fontSize: 11.5,
  },

  bar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: c.skeleton,
  },

  actions: {
    flexDirection: "row",
    gap: 11,
    marginTop: 12,
  },

  button: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
  },

  primary: {
    backgroundColor: c.gold,
  },

  secondary: {
    borderWidth: 1,
    borderColor: c.border,
  },

  buttonText: {
    color: c.text,
    fontSize: 14,
    fontWeight: "500",
  },

  title: {
    color: c.text,
    fontSize: 21,
    fontWeight: "700",
    marginTop: 14,
  },

  circles: {
    flexDirection: "row",
    gap: 9,
    marginTop: 12,
  },

  circle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },

  circleText: {
    color: c.muted,
    fontSize: 15,
    fontWeight: "600",
  },

  cardHeading: {
    color: c.text,
    fontSize: 14,
    fontWeight: "700",
  },

  progress: {
    flexDirection: "row",
    gap: 6,
    marginTop: 14,
  },

  step: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: c.skeleton,
  },
});
