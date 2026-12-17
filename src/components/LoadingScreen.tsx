import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import { verses } from "./verses";

export default function LoadingScreen({ onFinish }: { onFinish: () => void }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 2500,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: false, // width can't use the native driver
    });
    animation.start(({ finished }) => {
      if (finished) onFinish();
    });
    return () => animation.stop();
  }, [progress, onFinish]);

  const width = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0%", "100%"],
  });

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
        <Animated.View style={[s.fill, { width }]} />
      </View>
      <Text style={s.loading}>Loading…</Text>

      <Text style={s.verse}>“{verse.text}”</Text>
      <Text style={s.reference}>{verse.ref} · NIV</Text>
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
  verse: {
    color: "#D5D6DA",
    fontSize: 15,
    lineHeight: 23,
    textAlign: "center",
    marginTop: 40,
  },
  reference: { color: "#E2B659", fontSize: 11.5, marginTop: 9 },
});
