import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

// Shown for a moment after "Save devotion", instead of a plain pop-up.
export default function SavedOverlay() {
  return (
    <Animated.View entering={FadeIn.duration(200)} style={s.overlay}>
      <Animated.View
        entering={ZoomIn.springify().damping(14).delay(80)}
        style={s.circle}
      >
        <Ionicons name="checkmark" size={40} color="#15130D" />
      </Animated.View>
      <Animated.View
        entering={FadeInDown.delay(220).duration(260)}
        style={s.texts}
      >
        <Text style={s.title}>Devotion saved</Text>
        <Text style={s.subtitle}>Saved on this device.</Text>
      </Animated.View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15,16,19,0.97)",
    alignItems: "center",
    justifyContent: "center",
    gap: 22,
  },
  circle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#E2B659",
    alignItems: "center",
    justifyContent: "center",
  },
  texts: { alignItems: "center", gap: 6 },
  title: { color: "#ECEDEF", fontSize: 22, fontWeight: "700" },
  subtitle: { color: "#8E9099", fontSize: 14 },
});
