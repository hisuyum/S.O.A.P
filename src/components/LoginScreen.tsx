import { ComponentRef, useEffect, useRef, useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = {
  onSubmit: (data: { email: string; password: string }) => void;
  onGuest: () => void;
  onForgotPassword: () => void;
  onSignUp: () => void;
};

export default function LoginScreen({
  onSubmit,
  onGuest,
  onForgotPassword,
  onSignUp,
}: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () =>
      setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener("keyboardDidHide", () =>
      setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const fieldY = useRef<Record<string, number>>({});
  const track = (key: string) => (e: LayoutChangeEvent) => {
    fieldY.current[key] = e.nativeEvent.layout.y;
  };
  const reveal = (key: string) =>
    scrollRef.current?.scrollTo({
      y: Math.max((fieldY.current[key] ?? 0) - 24, 0),
      animated: true,
    });

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[
            s.content,
            { paddingBottom: keyboardOpen ? 300 : 40 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.hero}>
            <View style={s.letters}>
              {["S", "O", "A", "P"].map((letter) => (
                <View key={letter} style={s.tile}>
                  <Text style={s.letter}>{letter}</Text>
                </View>
              ))}
            </View>
            <Text style={s.title}>Welcome back</Text>
            <Text style={s.subtitle}>
              Log in to continue your daily devotion.
            </Text>
          </View>

          <View onLayout={track("email")}>
            <Text style={s.label}>Email</Text>
            <TextInput
              style={s.input}
              value={email}
              onChangeText={setEmail}
              onFocus={() => reveal("email")}
              placeholder="you@example.com"
              placeholderTextColor="#8E9099"
              autoCapitalize="none"
              autoComplete="off"
              importantForAutofill="no"
              keyboardType="email-address"
            />
          </View>

          <View onLayout={track("password")}>
            <Text style={s.label}>Password</Text>
            <View style={[s.input, s.passwordRow]}>
              <TextInput
                style={s.passwordInput}
                value={password}
                onChangeText={setPassword}
                onFocus={() => reveal("password")}
                placeholder="Enter your password"
                placeholderTextColor="#8E9099"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="off"
                importantForAutofill="no"
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? "Hide password" : "Show password"
                }
              >
                <Text style={s.show}>{showPassword ? "Hide" : "Show"}</Text>
              </Pressable>
            </View>
          </View>

          <Pressable
            onPress={onForgotPassword}
            hitSlop={8}
            accessibilityRole="button"
            style={s.forgot}
          >
            <Text style={s.forgotText}>Forgot password?</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => onSubmit({ email: email.trim(), password })}
            style={({ pressed }) => [s.button, s.primary, pressed && s.pressed]}
          >
            <Text style={s.primaryText}>Log in</Text>
          </Pressable>

          <Text style={s.or}>or</Text>

          <Pressable
            accessibilityRole="button"
            onPress={onGuest}
            style={({ pressed }) => [
              s.button,
              s.secondary,
              pressed && s.pressed,
            ]}
          >
            <Text style={s.secondaryText}>Continue as guest</Text>
          </Pressable>

          <Text style={s.note}>Guest entries stay on this device only.</Text>

          <View style={s.spacer} />

          <Text style={s.footer}>
            New here?{" "}
            <Text
              style={s.footerLink}
              onPress={onSignUp}
              accessibilityRole="link"
            >
              Create an account
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: "#0F1013" },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 40 },
  hero: { alignItems: "center", marginBottom: 20 },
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
  title: { color: "#ECEDEF", fontSize: 23, fontWeight: "700", marginTop: 14 },
  subtitle: { color: "#8E9099", fontSize: 13.5, marginTop: 14 },
  label: { color: "#8E9099", fontSize: 11.5, marginBottom: 7 },
  input: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#2A2C33",
    paddingHorizontal: 15,
    color: "#ECEDEF",
    fontSize: 14,
    marginBottom: 16,
  },
  passwordRow: { flexDirection: "row", alignItems: "center" },
  passwordInput: { flex: 1, color: "#ECEDEF", fontSize: 14, height: "100%" },
  show: { color: "#ECEDEF", fontSize: 12.5, fontWeight: "500" },
  forgot: { alignSelf: "flex-end", marginTop: -2, marginBottom: 16 },
  forgotText: { color: "#E2B659", fontSize: 12.5 },
  button: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#E2B659" },
  primaryText: { color: "#15130D", fontSize: 14, fontWeight: "500" },
  secondary: { borderWidth: 1, borderColor: "#2A2C33" },
  secondaryText: { color: "#ECEDEF", fontSize: 14, fontWeight: "500" },
  pressed: { opacity: 0.7 },
  or: {
    color: "#8E9099",
    fontSize: 12.5,
    textAlign: "center",
    marginVertical: 14,
  },
  note: {
    color: "#8E9099",
    fontSize: 11.5,
    textAlign: "center",
    marginTop: 18,
  },
  spacer: { flex: 1, minHeight: 24 },
  footer: { color: "#8E9099", fontSize: 13, textAlign: "center" },
  footerLink: { color: "#E2B659" },
});
