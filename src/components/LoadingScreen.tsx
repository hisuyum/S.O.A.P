import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { prettyRef } from "../lib/bible";
import { stripMarkers } from "./VerseText";
import { verses } from "./verses";

type Props = {
  progress: number; // 0 to 1, how much of the startup work is done
  label: string; // what the app is doing right now
};

export default function LoadingScreen({ progress, label }: Props) {
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.value = withTiming(progress, {
      duration: 350,
      easing: Easing.out(Easing.cubic),
    });
  }, [progress, fill]);
  const barStyle = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));

  const [verse] = useState(
    () => verses[Math.floor(Math.random() * verses.length)],
  );

  return (
    <View style={s.screen}>
      <View style={s.letters}>
        {["S", "O", "A", "P"].map((letter) => (
          <View key={letter} style={s.tile}>
            <Text style={s.letter}>{letter}</Text>
          </View>
        ))}
      </View>

      <View style={s.track}>
        <Animated.View style={[s.fill, barStyle]} />
      </View>
      <Text style={s.loading}>{label}</Text>

      <Animated.View entering={FadeIn.duration(400)} style={s.quote}>
        <Text style={s.verse}>“{stripMarkers(verse.text)}”</Text>
        <Text style={s.reference}>{prettyRef(verse.ref)} · KJV</Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#0F1013",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
  },
  letters: { flexDirection: "row", gap: 11 },
  tile: {
    width: 36,
    height: 36,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#2A2C33",
    backgroundColor: "#1A1B20",
    alignItems: "center",
    justifyContent: "center",
  },
  letter: { color: "#E2B659", fontSize: 16, fontWeight: "700" },
  track: {
    width: 160,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#2A2C33",
    overflow: "hidden",
    marginTop: 20,
  },
  fill: { height: "100%", borderRadius: 2, backgroundColor: "#E2B659" },
  loading: { color: "#8E9099", fontSize: 12, marginTop: 20 },
  quote: { alignItems: "center", marginTop: 40 },
  verse: {
    color: "#D5D6DA",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
  },
  reference: { color: "#E2B659", fontSize: 11.5, marginTop: 9 },
});
