import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useEffect, useState } from "react";
import {
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { FadeInDown, ZoomIn } from "react-native-reanimated";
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
import PressableScale from "./PressableScale";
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

// Each section slides up and fades in one after another.
function Enter({ index, children }: { index: number; children: ReactNode }) {
  return (
    <Animated.View entering={FadeInDown.delay(index * 55).duration(260)}>
      {children}
    </Animated.View>
  );
}

function Button({
  label,
  onPress,
  primary,
  flex,
  active,
}: {
  label: string;
  onPress?: () => void;
  primary?: boolean;
  flex?: number;
  active?: boolean; // gold outline, used for "Saved"
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={[
        s.button,
        primary ? s.primary : s.secondary,
        flex ? { flex } : null,
        active && { borderColor: c.gold },
      ]}
    >
      <Text
        style={[
          s.buttonText,
          primary && { color: c.onGold },
          active && { color: c.gold },
        ]}
      >
        {label}
      </Text>
    </PressableScale>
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
        <Enter index={0}>
          <View style={s.row}>
            <View>
              <Text style={s.greeting}>{greeting}</Text>
              <Text style={s.name}>{name}</Text>
            </View>
            {streakLoaded && (
              <Animated.View
                entering={ZoomIn.duration(220).delay(250)}
                style={s.streak}
              >
                <Text style={s.streakText}>
                  Streak · {streak} {streak === 1 ? "day" : "days"}
                </Text>
              </Animated.View>
            )}
          </View>
        </Enter>

        <Enter index={1}>
          <View style={s.card}>
            <View style={s.row}>
              <Text style={s.label}>Verse of the day</Text>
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
              <Button
                label="Write SOAP"
                primary
                flex={1}
                onPress={onWriteSoap}
              />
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
          </View>
        </Enter>

        <Enter index={2}>
          <PressableScale
            onPress={onStartNew}
            accessibilityRole="button"
            style={[s.card, s.rowCard]}
          >
            <Ionicons name="add-circle-outline" size={22} color={c.gold} />
            <View style={{ flex: 1 }}>
              <Text style={s.cardHeading}>Start a new devotion</Text>
              <Text style={[s.label, { marginTop: 2 }]}>
                About 10 minutes · Scripture, Observation, Application, Prayer
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={c.muted} />
          </PressableScale>
        </Enter>

        {draft && (
          <Enter index={3}>
            <PressableScale
              onPress={onContinueDraft}
              accessibilityRole="button"
              style={s.card}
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
            </PressableScale>
          </Enter>
        )}

        {recent && (
          <Enter index={4}>
            <Text style={[s.label, { marginBottom: 10 }]}>Recent</Text>
            <PressableScale
              onPress={onOpenRecent}
              accessibilityRole="button"
              style={[s.card, s.row]}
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
            </PressableScale>
          </Enter>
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
  rowCard: { flexDirection: "row", alignItems: "center", gap: 12 },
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
  label: { color: c.muted, fontSize: 12 },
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
  cardHeading: { color: c.text, fontSize: 14, fontWeight: "700" },
  progress: { flexDirection: "row", gap: 6, marginTop: 14 },
  step: { flex: 1, height: 4, borderRadius: 2, backgroundColor: c.skeleton },
});
