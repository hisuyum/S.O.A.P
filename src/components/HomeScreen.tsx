import { Ionicons } from "@expo/vector-icons";
import { ComponentProps, ReactNode, useEffect, useState } from "react";
import {
  Platform,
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
import { prettyRef } from "../lib/bible";
import type { Entry } from "../lib/localStore";
import {
  listSavedVerses,
  removeSavedVerse,
  saveVerse,
  verseId,
} from "../lib/localStore";
import { useGreeting } from "./useGreeting";
import { useVerseOfTheDay } from "./useVerseOfTheDay";
import VerseText from "./VerseText";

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

const STEP_NAMES = ["Scripture", "Observation", "Application", "Prayer"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const dayStart = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
function dateLabel(iso: string) {
  const d = new Date(iso);
  const diff = Math.round((dayStart(new Date()) - dayStart(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}
const has = (t?: string) => !!t && t.trim().length > 0;
const isComplete = (e: Entry) =>
  has(e.observation) &&
  (has(e.application) || has(e.oneThing)) &&
  has(e.prayer);

function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}

function Button({
  label,
  onPress,
  primary,
  icon,
  flex,
  active,
}: {
  label: string;
  onPress?: () => void;
  primary?: boolean;
  icon?: IconName;
  flex?: number;
  active?: boolean; // gold outline, used for "Saved"
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        primary ? s.primary : s.secondary,
        flex ? { flex } : null,
        active && { borderColor: c.gold },
        pressed && { opacity: 0.7 },
      ]}
    >
      {icon && <Ionicons name={icon} size={20} color={c.onGold} />}
      <Text
        style={[
          s.buttonText,
          primary && { color: c.onGold },
          active && { color: c.gold },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

type HomeProps = {
  name: string;
  streak: number;
  streakLoaded: boolean;
  onWriteSoap?: () => void; // starts a devotion with today's verse
  onStartNew?: () => void; // opens the New tab
  draft?: { passage: string; step: number } | null; // step is 1 to 4
  onContinueDraft?: () => void;
  recent?: Entry | null; // latest saved devotion
  onOpenRecent?: () => void;
  owner: string; // "guest" or the account id
};

export default function HomeScreen({
  name,
  streak,
  streakLoaded,
  onWriteSoap,
  onStartNew,
  draft,
  onContinueDraft,
  recent,
  onOpenRecent,
  owner,
}: HomeProps) {
  const insets = useSafeAreaInsets();
  const greeting = useGreeting();
  const votd = useVerseOfTheDay();

  // Save button: bookmarks today's verse so it shows on the Verses tab.
  const id = verseId(votd.verse.ref, "kjv");
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    listSavedVerses(owner).then((list) =>
      setSaved(list.some((v) => v.id === id)),
    );
  }, [owner, id]);
  const toggleSave = async () => {
    if (saved) {
      await removeSavedVerse(owner, id);
      setSaved(false);
    } else {
      await saveVerse(owner, {
        ref: prettyRef(votd.verse.ref),
        text: votd.verse.text,
        translation: "kjv",
      });
      setSaved(true);
    }
  };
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

        <Card>
          <View style={s.row}>
            <Text style={s.label}>VERSE OF THE DAY</Text>
            <Text style={s.label}>{votd.dateLabel}</Text>
          </View>
          <VerseText
            reference={votd.verse.ref}
            marked={votd.verse.marked}
            style={s.verseBig}
            numberStyle={s.verseNum}
          />
          <Text style={s.verseRef}>
            {votd.verse.ref} · {votd.version}
          </Text>
          <View style={s.actions}>
            <Button label="Write SOAP" primary flex={1} onPress={onWriteSoap} />
            <Button
              label="Share"
              onPress={() =>
                Share.share({
                  message: `${votd.verse.text} — ${votd.verse.ref} (${votd.version})`,
                })
              }
            />
            <Button
              label={saved ? "Saved" : "Save"}
              active={saved}
              onPress={toggleSave}
            />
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
            onPress={onStartNew}
          />
        </Card>

        {draft && (
          <Pressable
            onPress={onContinueDraft}
            accessibilityRole="button"
            style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}
          >
            <View style={s.row}>
              <Text style={s.cardHeading}>Continue draft</Text>
              <Text style={s.label}>Step {draft.step} of 4</Text>
            </View>
            <Text style={[s.label, { marginTop: 10 }]}>
              {draft.passage} · {STEP_NAMES[draft.step - 1]}
            </Text>
            <View style={s.progress}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    s.step,
                    i < draft.step && { backgroundColor: c.gold },
                  ]}
                />
              ))}
            </View>
          </Pressable>
        )}

        {recent && (
          <>
            <Text style={s.label}>RECENT</Text>
            <Pressable
              onPress={onOpenRecent}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.card,
                s.row,
                pressed && { opacity: 0.7 },
              ]}
            >
              <View>
                <Text style={s.cardHeading}>
                  {recent.passage || "Untitled passage"}
                </Text>
                <Text style={[s.label, { marginTop: 4 }]}>
                  {dateLabel(recent.createdAt)} ·{" "}
                  {isComplete(recent) ? "S O A P complete" : "Saved"}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={c.muted} />
            </Pressable>
          </>
        )}
      </ScrollView>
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
  verseBig: {
    fontFamily: Platform.select({ ios: "Georgia", default: "serif" }),
    fontSize: 19,
    lineHeight: 30,
    color: c.text,
    marginTop: 14,
  },
  verseNum: { fontSize: 13, color: c.muted },
  verseRef: { color: c.muted, fontSize: 13, marginTop: 14 },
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
});
