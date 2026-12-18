import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = {
  onCreateAccount: () => void;
  onGuest: () => void;
  onLogin: () => void;
};

export default function WelcomeScreen({
  onCreateAccount,
  onGuest,
  onLogin,
}: Props) {
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.hero}>
        <View style={s.letters}>
          {["S", "O", "A", "P"].map((letter) => (
            <View key={letter} style={s.tile}>
              <Text style={s.letter}>{letter}</Text>
            </View>
          ))}
        </View>
        <Text style={s.title}>Meet God in His Word</Text>
        <Text style={s.subtitle}>
          A simple daily devotion: Scripture, Observation, Application, Prayer.
        </Text>
      </View>

      <View style={s.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={onCreateAccount}
          style={({ pressed }) => [s.button, s.primary, pressed && s.pressed]}
        >
          <Text style={s.primaryText}>Create account</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={onGuest}
          style={({ pressed }) => [s.button, s.secondary, pressed && s.pressed]}
        >
          <Text style={s.secondaryText}>Continue as guest</Text>
        </Pressable>

        <Text style={s.note}>Guest entries stay on this device only.</Text>

        <Text style={s.login}>
          Already have an account?{" "}
          <Text style={s.loginLink} onPress={onLogin} accessibilityRole="link">
            Log in
          </Text>
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0F1013", paddingHorizontal: 20 },
  hero: { flex: 1, alignItems: "center", paddingTop: 80 },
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
  title: {
    color: "#ECEDEF",
    fontSize: 25,
    fontWeight: "700",
    marginTop: 20,
    textAlign: "center",
  },
  subtitle: {
    color: "#8E9099",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 18,
    paddingHorizontal: 20,
  },
  actions: { paddingBottom: 16 },
  button: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#E2B659" },
  primaryText: { color: "#15130D", fontSize: 14, fontWeight: "500" },
  secondary: { borderWidth: 1, borderColor: "#2A2C33", marginTop: 14 },
  secondaryText: { color: "#ECEDEF", fontSize: 14, fontWeight: "500" },
  pressed: { opacity: 0.7 },
  note: {
    color: "#8E9099",
    fontSize: 11.5,
    textAlign: "center",
    marginTop: 18,
  },
  login: {
    color: "#8E9099",
    fontSize: 13,
    textAlign: "center",
    marginTop: 18,
  },
  loginLink: { color: "#E2B659" },
});
