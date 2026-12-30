import { Ionicons } from "@expo/vector-icons";
import { ComponentRef, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  Keyboard,
  LayoutChangeEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, { FadeInLeft, FadeInRight } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  loadPassage,
  prettyRef,
  TranslationId,
  TRANSLATIONS,
} from "../lib/bible";
import {
  addEntry,
  clearDraft,
  Draft,
  getDraft,
  saveDraft,
} from "../lib/localStore";
import type { StartOption } from "./NewScreen";
import PressableScale from "./PressableScale";
import ProgressSegment from "./ProgressSegment";
import SavedOverlay from "./SavedOverlay";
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
  error: "#E5645B",
};

const STEPS = [
  {
    letter: "S",
    title: "Scripture",
    subtitle: "Choose the passage you are reading today.",
  },
  {
    letter: "O",
    title: "Observation",
    subtitle: "What does the passage say? Notice, don’t interpret yet.",
  },
  {
    letter: "A",
    title: "Application",
    subtitle: "How does this passage speak to your life today?",
  },
  {
    letter: "P",
    title: "Prayer",
    subtitle: "Respond to God in your own words.",
  },
];

const OBSERVATION_PROMPTS = [
  "Who is speaking?",
  "What is repeated?",
  "About God",
];
const PRAYER_STARTERS: [string, string][] = [
  ["Thank", "Thank you, God, for "],
  ["Confess", "Lord, I confess "],
  ["Ask", "Lord, I ask you to "],
  ["Surrender", "I surrender to you "],
];

type Props = {
  owner: string; // "guest" or the account id
  start: StartOption;
  // Opens the flow on this verse (used by the Verses tab).
  prefill?: { passage: string; text: string; translation: TranslationId };
  onClose: () => void; // left the flow (draft saved or discarded)
  onSaved: () => void; // devotion saved
};

function Chip({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={{ top: 4, bottom: 4 }}
      style={s.chip}
    >
      <Text style={s.chipText}>{label}</Text>
    </PressableScale>
  );
}

export default function DevotionFlow({
  owner,
  start,
  prefill,
  onClose,
  onSaved,
}: Props) {
  const insets = useSafeAreaInsets();
  const votd = useVerseOfTheDay();

  const [ready, setReady] = useState(start !== "draft");
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const savingRef = useRef(false);
  const prevStep = useRef(0);
  const forward = step >= prevStep.current;
  useEffect(() => {
    prevStep.current = step;
  });

  const [passage, setPassage] = useState(
    start === "verse" ? (prefill?.passage ?? prettyRef(votd.verse.ref)) : "",
  );
  const [translation, setTranslation] = useState<TranslationId>(
    prefill?.translation ?? "kjv",
  );
  const [verseText, setVerseText] = useState(
    start === "verse" ? (prefill?.text ?? votd.verse.text) : "",
  );
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string>();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showVerse, setShowVerse] = useState(false);

  const [observation, setObservation] = useState("");
  const [application, setApplication] = useState("");
  const [oneThing, setOneThing] = useState("");
  const [remind, setRemind] = useState(false);
  const [prayer, setPrayer] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Keyboard handling: keep the field you are typing in, and the Back and Next
  // buttons, above the keyboard. Some phones shrink the screen for the keyboard
  // on their own and some don't, so we measure and add space only when needed.
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const fieldY = useRef<Record<string, number>>({});
  const focusedRef = useRef("");
  const rootH = useRef(0);
  const baseH = useRef(0);
  const kbShown = useRef(false);
  const [kbOpen, setKbOpen] = useState(false);
  const [kbPad, setKbPad] = useState(0);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (e) => {
      kbShown.current = true;
      setKbOpen(true);
      const height = e.endCoordinates.height;
      setTimeout(() => {
        const shrunk = baseH.current ? baseH.current - rootH.current : 0;
        const extra = height - shrunk;
        setKbPad(extra > 24 ? extra : 0);
      }, 120);
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      kbShown.current = false;
      setKbOpen(false);
      setKbPad(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const track = (key: string) => (e: LayoutChangeEvent) => {
    fieldY.current[key] = e.nativeEvent.layout.y;
  };
  const reveal = (key: string) =>
    setTimeout(
      () =>
        scrollRef.current?.scrollTo({
          y: Math.max((fieldY.current[key] ?? 0) - 16, 0),
          animated: true,
        }),
      250,
    );
  // Single-line inputs scroll into view; text areas also follow the text as
  // it grows, so the line you are writing stays visible.
  const field = (key: string) => ({ onFocus: () => reveal(key) });
  const area = (key: string) => ({
    onFocus: () => {
      focusedRef.current = key;
      reveal(key);
    },
    onBlur: () => {
      if (focusedRef.current === key) focusedRef.current = "";
    },
    onContentSizeChange: () => {
      if (focusedRef.current === key)
        scrollRef.current?.scrollToEnd({ animated: true });
    },
    scrollEnabled: false,
  });

  // "Continue draft": restore what was saved.
  useEffect(() => {
    if (start !== "draft") return;
    getDraft(owner).then((d) => {
      if (d) {
        setStep(d.step);
        setPassage(d.passage);
        setTranslation(d.translation as TranslationId);
        setVerseText(d.verseText);
        setObservation(d.observation);
        setApplication(d.application);
        setOneThing(d.oneThing);
        setRemind(d.remindEvening);
        setPrayer(d.prayer);
        setTags(d.tags);
      }
      setReady(true);
    });
  }, []);

  const buildDraft = (): Draft => ({
    step,
    passage,
    translation,
    verseText,
    observation,
    application,
    oneThing,
    remindEvening: remind,
    prayer,
    tags,
    updatedAt: new Date().toISOString(),
  });
  const persist = () => saveDraft(owner, buildDraft()).catch(() => {});

  // Save automatically whenever the person moves to another step.
  useEffect(() => {
    if (ready && step > 0) persist();
  }, [step]);

  const dirty =
    step > 0 ||
    [observation, application, oneThing, prayer].some((t) => t.trim()) ||
    tags.length > 0;

  const requestClose = () => {
    if (!dirty && !passage.trim()) {
      onClose();
      return;
    }
    Alert.alert("Leave this devotion?", "Save it as a draft to finish later.", [
      { text: "Keep writing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: onClose },
      {
        text: "Save draft",
        onPress: async () => {
          await persist();
          onClose();
        },
      },
    ]);
  };

  const saveDraftAndClose = async () => {
    if (dirty || passage.trim()) await persist();
    onClose();
  };

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (menuOpen) setMenuOpen(false);
      else if (step > 0) setStep((n) => n - 1);
      else requestClose();
      return true;
    });
    return () => sub.remove();
  });

  const load = async (id: TranslationId = translation) => {
    if (!passage.trim()) {
      setLoadError("Type a passage, like John 3:16-18.");
      return;
    }
    setLoading(true);
    setLoadError(undefined);
    try {
      const result = await loadPassage(passage, id);
      setPassage(result.reference);
      setVerseText(result.text);
    } catch (e) {
      setVerseText("");
      setLoadError(e instanceof Error ? e.message : "Couldn't load the verse.");
    } finally {
      setLoading(false);
    }
  };

  const pickTranslation = (id: TranslationId) => {
    setTranslation(id);
    setMenuOpen(false);
    if (passage.trim()) load(id);
  };

  const useVerseOfTheDayHere = () => {
    setPassage(prettyRef(votd.verse.ref));
    setTranslation("kjv");
    setVerseText(votd.verse.text);
    setLoadError(undefined);
  };

  const next = async () => {
    if (step === 0) {
      if (!passage.trim()) {
        setLoadError("Type a passage, like John 3:16-18.");
        return;
      }
      if (!verseText) await load();
    }
    setStep((n) => Math.min(n + 1, 3));
  };

  const finish = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    await addEntry(owner, {
      passage,
      scripture: verseText,
      translation,
      observation,
      application,
      oneThing,
      remindEvening: remind,
      prayer,
      tags,
    });
    await clearDraft(owner);
    setDone(true);
    setTimeout(onSaved, 1300);
  };

  const addTag = () => {
    const t = tagInput.trim().replace(/^#/, "");
    if (t && !tags.includes(t) && tags.length < 10) setTags([...tags, t]);
    setTagInput("");
  };

  const append = (current: string, addition: string) =>
    current + (current && !current.endsWith("\n") ? "\n" : "") + addition;

  if (!ready) {
    return (
      <View style={[s.screen, s.center]}>
        <ActivityIndicator color={c.gold} />
      </View>
    );
  }

  const info = STEPS[step];
  const label = TRANSLATIONS.find((t) => t.id === translation)?.label ?? "";
  const firstLine = (t: string) => t.trim().split("\n")[0];

  const verseCard = (
    <View style={s.verseCard}>
      <View style={s.rowBetween}>
        <Text style={s.verseRef}>
          {passage} · {label}
        </Text>
        {verseText ? (
          <Pressable onPress={() => setShowVerse((v) => !v)} hitSlop={8}>
            <Text style={s.small}>
              {showVerse ? "Hide verse" : "Show verse"}
            </Text>
          </Pressable>
        ) : null}
      </View>
      {verseText ? (
        <Text
          style={[s.verseSmall, { marginTop: 8 }]}
          numberOfLines={showVerse ? undefined : 2}
        >
          {verseText}
        </Text>
      ) : (
        <Text style={[s.small, { marginTop: 8 }]}>
          Verse text unavailable. You can still write your notes.
        </Text>
      )}
    </View>
  );

  return (
    <SafeAreaView
      style={[s.screen, { paddingBottom: kbPad }]}
      edges={["top", "left", "right"]}
      onLayout={(e) => {
        const h = e.nativeEvent.layout.height;
        rootH.current = h;
        if (!kbShown.current) baseH.current = h;
      }}
    >
      <View style={s.header}>
        <Pressable
          onPress={requestClose}
          style={s.iconButton}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <Ionicons name="close" size={22} color={c.text} />
        </Pressable>
        <Text style={s.headerTitle}>New devotion</Text>
        <Pressable
          onPress={saveDraftAndClose}
          style={s.saveDraft}
          accessibilityRole="button"
        >
          <Text style={s.saveDraftText}>Save draft</Text>
        </Pressable>
      </View>

      <View style={s.progress}>
        {STEPS.map((_, i) => (
          <ProgressSegment key={i} filled={i <= step} />
        ))}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.titleRow}>
          <View style={s.badge}>
            <Text style={s.badgeText}>{info.letter}</Text>
          </View>
          <View>
            <Text style={s.small}>Step {step + 1} of 4</Text>
            <Text style={s.title}>{info.title}</Text>
          </View>
        </View>
        <Text style={s.subtitle}>{info.subtitle}</Text>

        <Animated.View
          key={step}
          entering={
            forward ? FadeInRight.duration(240) : FadeInLeft.duration(240)
          }
        >
          {step === 0 && (
            <>
              <Text style={s.label} onLayout={track("passage")}>
                Passage
              </Text>
              <TextInput
                style={s.input}
                value={passage}
                onChangeText={(v) => {
                  setPassage(v);
                  setLoadError(undefined);
                }}
                placeholder="Type a book, chapter and verse"
                placeholderTextColor={c.muted}
                autoCapitalize="words"
                autoFocus={start === "passage"}
                {...field("passage")}
                returnKeyType="search"
                onSubmitEditing={() => load()}
              />

              <View style={s.row}>
                <Pressable
                  onPress={() => setMenuOpen((o) => !o)}
                  style={[s.dropdown]}
                  accessibilityRole="button"
                >
                  <Text style={s.dropdownText}>{label}</Text>
                  <Ionicons name="chevron-down" size={16} color={c.text} />
                </Pressable>
                <Pressable
                  onPress={() => load()}
                  style={[s.loadButton]}
                  accessibilityRole="button"
                >
                  <Text style={s.loadText}>Load verse</Text>
                </Pressable>
              </View>

              {menuOpen && (
                <View style={s.menu}>
                  {TRANSLATIONS.map((t) => (
                    <Pressable
                      key={t.id}
                      onPress={() => pickTranslation(t.id)}
                      style={s.menuItem}
                    >
                      <Text style={s.menuText}>
                        {t.label} · {t.name}
                      </Text>
                      {t.id === translation && (
                        <Ionicons name="checkmark" size={18} color={c.gold} />
                      )}
                    </Pressable>
                  ))}
                </View>
              )}

              <View style={s.box}>
                <Text style={s.small}>
                  {(passage || "Passage").toUpperCase()}
                </Text>
                {loading ? (
                  <ActivityIndicator color={c.gold} style={{ marginTop: 14 }} />
                ) : verseText ? (
                  <Text style={[s.verseSmall, { marginTop: 10 }]}>
                    {verseText}
                  </Text>
                ) : loadError ? (
                  <Text style={[s.errorText, { marginTop: 10 }]}>
                    {loadError}
                  </Text>
                ) : (
                  <View style={{ marginTop: 12, gap: 10 }}>
                    {["100%", "100%", "100%", "55%"].map((w, i) => (
                      <View
                        key={i}
                        style={[s.bar, { width: w as `${number}%` }]}
                      />
                    ))}
                  </View>
                )}
              </View>

              <Text style={[s.label, { marginTop: 22 }]}>OR START FROM</Text>
              <View style={s.chips}>
                <Chip label="Verse of the day" onPress={useVerseOfTheDayHere} />
                <Chip
                  label="Reading plan"
                  onPress={() =>
                    Alert.alert(
                      "Coming soon",
                      "Reading plans are not ready yet.",
                    )
                  }
                />
                <Chip
                  label="Browse Bible"
                  onPress={() =>
                    Alert.alert(
                      "Coming soon",
                      "Browsing the Bible is not ready yet.",
                    )
                  }
                />
              </View>
            </>
          )}

          {step === 1 && (
            <>
              {verseCard}
              <View style={[s.chips, { marginTop: 14 }]}>
                {OBSERVATION_PROMPTS.map((p) => (
                  <Chip
                    key={p}
                    label={p}
                    onPress={() => setObservation(append(observation, p + " "))}
                  />
                ))}
              </View>
              <Text
                style={[s.label, { marginTop: 18 }]}
                onLayout={track("obs")}
              >
                My observations
              </Text>
              <TextInput
                style={[s.input, s.area, { minHeight: 180 }]}
                value={observation}
                onChangeText={setObservation}
                {...area("obs")}
                placeholder="Write what you notice in the passage"
                placeholderTextColor={c.muted}
                multiline
                textAlignVertical="top"
              />
            </>
          )}

          {step === 2 && (
            <>
              {verseCard}
              <Text
                style={[s.label, { marginTop: 18 }]}
                onLayout={track("app")}
              >
                What is God saying to me?
              </Text>
              <TextInput
                style={[s.input, s.area, { minHeight: 150 }]}
                value={application}
                onChangeText={setApplication}
                {...area("app")}
                placeholder="Write how this applies to you"
                placeholderTextColor={c.muted}
                multiline
                textAlignVertical="top"
              />
              <Text
                style={[s.label, { marginTop: 18 }]}
                onLayout={track("one")}
              >
                One thing I will do
              </Text>
              <TextInput
                style={s.input}
                value={oneThing}
                onChangeText={setOneThing}
                {...field("one")}
                placeholder="A small step for today"
                placeholderTextColor={c.muted}
              />
              <Pressable
                onPress={() => setRemind((r) => !r)}
                style={s.checkRow}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: remind }}
              >
                <Text style={s.checkText}>Remind me this evening</Text>
                <View style={[s.box22, remind && s.box22On]}>
                  {remind && (
                    <Ionicons name="checkmark" size={16} color={c.onGold} />
                  )}
                </View>
              </Pressable>
            </>
          )}

          {step === 3 && (
            <>
              <View style={[s.chips, { marginTop: 4 }]}>
                {PRAYER_STARTERS.map(([name, text]) => (
                  <Chip
                    key={name}
                    label={name}
                    onPress={() => setPrayer(append(prayer, text))}
                  />
                ))}
              </View>
              <Text
                style={[s.label, { marginTop: 18 }]}
                onLayout={track("prayer")}
              >
                My prayer
              </Text>
              <TextInput
                style={[s.input, s.area, { minHeight: 130 }]}
                value={prayer}
                onChangeText={setPrayer}
                {...area("prayer")}
                placeholder="Write your prayer"
                placeholderTextColor={c.muted}
                multiline
                textAlignVertical="top"
              />

              <View style={[s.box, { marginTop: 18 }]}>
                <Text style={s.small}>YOUR SOAP</Text>
                {[
                  ["S", passage],
                  ["O", firstLine(observation)],
                  ["A", firstLine(oneThing || application)],
                  ["P", firstLine(prayer)],
                ].map(([letter, text]) => (
                  <View key={letter} style={s.soapRow}>
                    <View style={s.badgeSmall}>
                      <Text style={s.badgeText}>{letter}</Text>
                    </View>
                    {text ? (
                      <Text style={s.soapText} numberOfLines={1}>
                        {text}
                      </Text>
                    ) : (
                      <View style={[s.bar, { flex: 1 }]} />
                    )}
                  </View>
                ))}
              </View>

              <Text
                style={[s.label, { marginTop: 18 }]}
                onLayout={track("tags")}
              >
                Tags
              </Text>
              <TextInput
                style={s.input}
                value={tagInput}
                onChangeText={setTagInput}
                {...field("tags")}
                onSubmitEditing={addTag}
                placeholder="Add a tag, like peace or family"
                placeholderTextColor={c.muted}
                returnKeyType="done"
                autoCapitalize="none"
              />
              {tags.length > 0 && (
                <View style={[s.chips, { marginTop: 10 }]}>
                  {tags.map((t) => (
                    <Pressable
                      key={t}
                      onPress={() => setTags(tags.filter((x) => x !== t))}
                      style={[s.chip, s.tag]}
                      accessibilityLabel={`Remove tag ${t}`}
                    >
                      <Text style={s.chipText}>#{t} ✕</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          )}
        </Animated.View>
      </ScrollView>

      <View
        style={[s.footer, { paddingBottom: kbOpen ? 12 : insets.bottom + 12 }]}
      >
        {step > 0 && (
          <PressableScale
            onPress={() => setStep((n) => n - 1)}
            style={[s.footerButton, s.back]}
            accessibilityRole="button"
          >
            <Text style={s.backText}>Back</Text>
          </PressableScale>
        )}
        <PressableScale
          onPress={step === 3 ? finish : next}
          style={[s.footerButton, s.primary, { flex: step === 0 ? 1 : 1.7 }]}
          accessibilityRole="button"
        >
          <Text style={s.primaryText}>
            {step === 3 ? "Save devotion" : `Next: ${STEPS[step + 1].title}`}
          </Text>
        </PressableScale>
      </View>
      {done && <SavedOverlay />}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  center: { alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: c.muted, fontSize: 12.5 },
  saveDraft: {
    height: 44,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  saveDraftText: { color: c.text, fontSize: 14 },
  progress: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 14,
  },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: c.border },
  content: { padding: 20, paddingBottom: 60 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: c.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeSmall: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: c.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: c.onGold, fontSize: 16, fontWeight: "700" },
  title: { color: c.text, fontSize: 26, fontWeight: "700" },
  small: { color: c.muted, fontSize: 11.5 },
  subtitle: { color: c.muted, fontSize: 13, marginTop: 14, marginBottom: 14 },
  label: { color: c.muted, fontSize: 12, marginBottom: 8 },
  input: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: c.text,
    fontSize: 15,
  },
  area: { lineHeight: 22 },
  row: { flexDirection: "row", gap: 12, marginTop: 14 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdown: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  dropdownText: { color: c.text, fontSize: 15 },
  loadButton: {
    flex: 1.3,
    height: 50,
    borderRadius: 14,
    backgroundColor: c.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  loadText: { color: c.onGold, fontSize: 15, fontWeight: "500" },
  menu: {
    marginTop: 8,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  menuText: { color: c.text, fontSize: 14 },
  box: {
    marginTop: 14,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 16,
  },
  verseSmall: { color: c.text, fontSize: 15, lineHeight: 22 },
  bar: { height: 8, borderRadius: 4, backgroundColor: c.skeleton },
  errorText: { color: c.error, fontSize: 13, lineHeight: 19 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipText: { color: c.text, fontSize: 13 },
  tag: { backgroundColor: "transparent" },
  verseCard: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 16,
  },
  verseRef: { color: c.text, fontSize: 14, fontWeight: "700" },
  checkRow: {
    marginTop: 14,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  checkText: { color: c.text, fontSize: 15 },
  box22: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  box22On: { backgroundColor: c.gold, borderColor: c.gold },
  soapRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 14,
  },
  soapText: { flex: 1, color: c.text, fontSize: 14 },
  footer: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: c.border,
    backgroundColor: c.bg,
  },
  footerButton: {
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  back: {
    flex: 1,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
  },
  backText: { color: c.text, fontSize: 14, fontWeight: "500" },
  primary: { backgroundColor: c.gold },
  primaryText: { color: c.onGold, fontSize: 14, fontWeight: "500" },
});
