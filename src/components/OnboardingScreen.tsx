import AsyncStorage from "@react-native-async-storage/async-storage";
import { ComponentRef, useRef, useState } from "react";
import {
  Alert,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Extrapolation,
  FadeIn,
  SharedValue,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { enableDailyReminder } from "../lib/reminders";
import PressableScale from "./PressableScale";
import { useVerseOfTheDay } from "./useVerseOfTheDay";
import VerseText from "./VerseText";

const c = {
  bg: "#0F1013",
  card: "#1A1B20",
  border: "#2A2C33",
  text: "#ECEDEF",
  muted: "#8E9099",
  gold: "#E2B659",
  onGold: "#15130D",
};

const STEPS = 3;
const TIMES = [
  "5:30 AM",
  "6:00 AM",
  "6:30 AM",
  "7:00 AM",
  "8:00 AM",
  "9:00 PM",
];

const SOAP = [
  { letter: "S", word: "Scripture", text: "Read a passage slowly." },
  { letter: "O", word: "Observation", text: "What do you notice in it?" },
  { letter: "A", word: "Application", text: "What will you do about it?" },
  { letter: "P", word: "Prayer", text: "Talk to God about it." },
];

type Props = {
  // true = the user chose to start their first SOAP right away
  onFinish: (startFirst: boolean) => void;
};

function PrimaryButton({
  label,
  onPress,
  flex,
}: {
  label: string;
  onPress: () => void;
  flex?: number;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={[s.button, s.primary, flex ? { flex } : null]}
    >
      <Text style={s.primaryText}>{label}</Text>
    </PressableScale>
  );
}

function GhostButton({
  label,
  onPress,
  flex,
}: {
  label: string;
  onPress: () => void;
  flex?: number;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={[s.button, s.ghost, flex ? { flex } : null]}
    >
      <Text style={s.ghostText}>{label}</Text>
    </PressableScale>
  );
}

// One of the three progress dots. It stretches and turns gold as its page
// slides into view, following your finger while you swipe.
function Dot({
  index,
  scrollX,
  width,
}: {
  index: number;
  scrollX: SharedValue<number>;
  width: number;
}) {
  const style = useAnimatedStyle(() => {
    const page = scrollX.value / width;
    const t = interpolate(
      page,
      [index - 1, index, index + 1],
      [0, 1, 0],
      Extrapolation.CLAMP,
    );
    return {
      width: 8 + 14 * t,
      backgroundColor: interpolateColor(t, [0, 1], ["#2A2C33", "#E2B659"]),
    };
  });
  return <Animated.View style={[s.dot, style]} />;
}

export default function OnboardingScreen({ onFinish }: Props) {
  const [step, setStep] = useState(0);
  const { width } = useWindowDimensions();
  const votd = useVerseOfTheDay();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollX = useSharedValue(0);
  const autoScrolling = useRef(false);

  // Move to a page with the buttons; swiping does the same by itself.
  const goTo = (i: number) => {
    autoScrolling.current = true;
    setTimeout(() => (autoScrolling.current = false), 450);
    setStep(i);
    scrollRef.current?.scrollTo({ x: i * width, animated: true });
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    scrollX.value = x;
    const page = Math.round(x / width);
    if (!autoScrolling.current && page !== step && page >= 0 && page < STEPS) {
      setStep(page);
    }
  };
  const [pick, setPick] = useState("6:30 AM");
  const [reminder, setReminder] = useState<string | null>(null);

  // Remember that onboarding was seen so it only shows once.
  const finish = async (startFirst: boolean) => {
    try {
      await AsyncStorage.setItem("onboardingSeen", "1");
      if (reminder) await AsyncStorage.setItem("reminderTime", reminder);
    } catch {
      // not critical: worst case the intro shows again next time
    }
    onFinish(startFirst);
  };

  const next = () => goTo(Math.min(step + 1, STEPS - 1));

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.topRow}>
        {step > 0 ? (
          <Pressable
            onPress={() => goTo(step - 1)}
            hitSlop={12}
            accessibilityRole="button"
          >
            <Text style={s.topText}>Back</Text>
          </Pressable>
        ) : (
          <View />
        )}
        <Pressable
          onPress={() => finish(false)}
          hitSlop={12}
          accessibilityRole="button"
        >
          <Text style={s.topText}>Skip for now</Text>
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={onScroll}
        style={s.pager}
      >
        <View style={[s.page, { width }]}>
          <Text style={s.title}>Meet S.O.A.P.</Text>
          <Text style={s.subtitle}>
            A simple way to spend time in God's Word each day.
          </Text>
          <View style={s.list}>
            {SOAP.map((item) => (
              <View key={item.letter} style={s.soapRow}>
                <View style={s.tile}>
                  <Text style={s.tileLetter}>{item.letter}</Text>
                </View>
                <View style={s.soapText}>
                  <Text style={s.word}>{item.word}</Text>
                  <Text style={s.detail}>{item.text}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={[s.page, { width }]}>
          <Text style={s.title}>When do you want to write?</Text>
          <Text style={s.subtitle}>
            Pick a daily reminder. You can change it any time in Me.
          </Text>
          <View style={s.chips}>
            {TIMES.map((time) => {
              const selected = time === pick;
              return (
                <Pressable
                  key={time}
                  onPress={() => setPick(time)}
                  style={[s.chip, selected && s.chipSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[s.chipText, selected && { color: c.gold }]}>
                    {time}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={[s.page, { width }]}>
          <Text style={s.title}>Write your first one</Text>
          <Text style={s.subtitle}>
            Start with today's verse. It takes about 10 minutes.
          </Text>
          <View style={s.card}>
            <Text style={s.cardLabel}>Today's verse</Text>
            <VerseText
              reference={votd.verse.ref}
              marked={votd.verse.marked}
              style={s.verse}
              numberStyle={s.verseNum}
            />
            <Text style={s.cardLabel}>
              {votd.verse.ref} · {votd.version}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={s.footer}>
        <View style={s.dots}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <Dot key={i} index={i} scrollX={scrollX} width={width} />
          ))}
        </View>

        <Animated.View key={step} entering={FadeIn.duration(220)}>
          {step === 0 && <PrimaryButton label="Next" onPress={next} />}

          {step === 1 && (
            <View style={s.buttonRow}>
              <GhostButton
                label="Not now"
                flex={1}
                onPress={() => {
                  setReminder(null);
                  next();
                }}
              />
              <PrimaryButton
                label="Set reminder"
                flex={1.4}
                onPress={async () => {
                  // Schedules a real daily notification (asks permission first).
                  const ok = await enableDailyReminder(pick);
                  if (ok) {
                    setReminder(pick);
                  } else {
                    Alert.alert(
                      "Notifications are off",
                      "Allow notifications for S.O.A.P in your phone's settings, then turn the reminder on in Me.",
                    );
                  }
                  next();
                }}
              />
            </View>
          )}

          {step === 2 && (
            <View style={s.buttonRow}>
              <GhostButton
                label="Skip for now"
                flex={1}
                onPress={() => finish(false)}
              />
              <PrimaryButton
                label="Start my first SOAP"
                flex={1.4}
                onPress={() => finish(true)}
              />
            </View>
          )}
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg, paddingHorizontal: 20 },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 12,
    minHeight: 40,
  },
  topText: { color: c.muted, fontSize: 13.5 },
  pager: { flex: 1, marginHorizontal: -20 },
  page: { paddingHorizontal: 20, justifyContent: "center" },
  body: { flex: 1, justifyContent: "center" },
  title: { color: c.text, fontSize: 26, fontWeight: "700" },
  subtitle: {
    color: c.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 28,
  },
  list: { gap: 14 },
  soapRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 14,
  },
  tile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLetter: { color: c.gold, fontSize: 18, fontWeight: "700" },
  soapText: { flex: 1 },
  word: { color: c.text, fontSize: 15, fontWeight: "700" },
  detail: { color: c.muted, fontSize: 13, marginTop: 3 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  chip: {
    width: "30%",
    flexGrow: 1,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { borderColor: c.gold },
  chipText: { color: c.text, fontSize: 14 },
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 16,
  },
  verse: {
    fontFamily: Platform.select({ ios: "Georgia", default: "serif" }),
    fontSize: 18,
    lineHeight: 28,
    color: c.text,
    marginVertical: 12,
  },
  verseNum: { fontSize: 12, color: c.muted },
  cardLabel: { color: c.muted, fontSize: 11.5 },
  cardTitle: {
    color: c.text,
    fontSize: 21,
    fontWeight: "700",
    marginVertical: 10,
  },
  footer: { paddingBottom: 24 },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 20,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.border },
  dotActive: { backgroundColor: c.gold, width: 22 },
  button: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: c.gold },
  primaryText: { color: c.onGold, fontSize: 14, fontWeight: "500" },
  ghost: { borderWidth: 1, borderColor: c.border },
  buttonRow: { flexDirection: "row", gap: 12 },
  ghostText: { color: c.text, fontSize: 14, fontWeight: "500" },
  pressed: { opacity: 0.7 },
});
