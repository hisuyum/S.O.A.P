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

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD_LENGTH = 8;

type Errors = { name?: string; email?: string; password?: string };

type Props = {
  onSubmit: (data: { name: string; email: string; password: string }) => void;
  onGuest: () => void;
  onLogin: () => void;
};

export default function SignupScreen({ onSubmit, onGuest, onLogin }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const clearError = (key: keyof Errors) =>
    setErrors((e) => ({ ...e, [key]: undefined }));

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

  const handleSubmit = () => {
    const next: Errors = {};
    if (!name.trim()) next.name = "Please enter your name.";
    if (!email.trim()) next.email = "Please enter your email.";
    else if (!EMAIL_PATTERN.test(email.trim()))
      next.email = "Please enter a valid email address.";
    if (!password) next.password = "Please enter a password.";
    else {
      const missing: string[] = [];
      if (password.length < MIN_PASSWORD_LENGTH)
        missing.push(`at least ${MIN_PASSWORD_LENGTH} characters`);
      if (!/\d/.test(password)) missing.push("a number");
      if (!/[^A-Za-z0-9\s]/.test(password)) missing.push("a special character");
      if (missing.length)
        next.password = `Password needs ${missing.join(", ")}.`;
    }
    setErrors(next);

    const first = (["name", "email", "password"] as const).find((k) => next[k]);
    if (first) {
      reveal(first);
      return;
    }
    onSubmit({ name: name.trim(), email: email.trim(), password });
  };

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
            <Text style={s.title}>Create your account</Text>
            <Text style={s.subtitle}>Start your daily devotion journey.</Text>
          </View>

          <View onLayout={track("name")}>
            <Text style={s.label}>Name</Text>
            <TextInput
              style={[s.input, errors.name && s.inputError]}
              value={name}
              onChangeText={(v) => {
                setName(v);
                clearError("name");
              }}
              onFocus={() => reveal("name")}
              placeholder="Your name"
              placeholderTextColor="#8E9099"
              autoCapitalize="words"
              autoComplete="off"
              importantForAutofill="no"
            />
            {errors.name && <Text style={s.errorText}>{errors.name}</Text>}
          </View>

          <View onLayout={track("email")}>
            <Text style={s.label}>Email</Text>
            <TextInput
              style={[s.input, errors.email && s.inputError]}
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                clearError("email");
              }}
              onFocus={() => reveal("email")}
              placeholder="you@example.com"
              placeholderTextColor="#8E9099"
              autoCapitalize="none"
              autoComplete="off"
              importantForAutofill="no"
              keyboardType="email-address"
            />
            {errors.email && <Text style={s.errorText}>{errors.email}</Text>}
          </View>

          <View onLayout={track("password")}>
            <Text style={s.label}>Password</Text>
            <View
              style={[s.input, s.passwordRow, errors.password && s.inputError]}
            >
              <TextInput
                style={s.passwordInput}
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  clearError("password");
                }}
                onFocus={() => reveal("password")}
                placeholder="Create a password"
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
            {errors.password && (
              <Text style={s.errorText}>{errors.password}</Text>
            )}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handleSubmit}
            style={({ pressed }) => [
              s.button,
              s.primary,
              s.gapTop,
              pressed && s.pressed,
            ]}
          >
            <Text style={s.primaryText}>Create account</Text>
          </Pressable>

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

          <View style={s.spacer} />

          <Text style={s.login}>
            Already have an account?{" "}
            <Text
              style={s.loginLink}
              onPress={onLogin}
              accessibilityRole="link"
            >
              Log in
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
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 40,
  },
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
  inputError: { borderColor: "#E5645B" },
  errorText: {
    color: "#E5645B",
    fontSize: 12,
    marginTop: -10,
    marginBottom: 14,
  },
  passwordRow: { flexDirection: "row", alignItems: "center" },
  passwordInput: { flex: 1, color: "#ECEDEF", fontSize: 14, height: "100%" },
  show: { color: "#ECEDEF", fontSize: 12.5, fontWeight: "500" },
  button: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  gapTop: { marginTop: 2 },
  primary: { backgroundColor: "#E2B659" },
  primaryText: { color: "#15130D", fontSize: 14, fontWeight: "500" },
  secondary: { borderWidth: 1, borderColor: "#2A2C33", marginTop: 14 },
  secondaryText: { color: "#ECEDEF", fontSize: 14, fontWeight: "500" },
  pressed: { opacity: 0.7 },
  spacer: { flex: 1, minHeight: 24 },
  login: { color: "#8E9099", fontSize: 13, textAlign: "center" },
  loginLink: { color: "#E2B659" },
});
