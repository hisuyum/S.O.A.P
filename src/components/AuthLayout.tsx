import { ReactNode, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const muted = "#8E9099";

type LayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  centered?: boolean; // vertically center the whole form on the screen
};

export default function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  centered,
}: LayoutProps) {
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

  return (
    <SafeAreaView style={s.screen}>
      <KeyboardAvoidingView
        style={s.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            s.content,
            centered && s.centered,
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
            <Text style={s.title}>{title}</Text>
            <Text style={s.subtitle}>{subtitle}</Text>
          </View>

          {children}

          {!centered && <View style={s.spacer} />}
          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type FieldProps = TextInputProps & {
  label: string;
  error?: string;
  secureToggle?: boolean;
};

export function Field({ label, error, secureToggle, ...input }: FieldProps) {
  const [hidden, setHidden] = useState(true);
  const box = [s.input, error ? s.inputError : null];

  return (
    <View>
      <Text style={s.label}>{label}</Text>
      {secureToggle ? (
        <View style={[...box, s.row]}>
          <TextInput
            autoCapitalize="none"
            autoComplete="off"
            importantForAutofill="no"
            placeholderTextColor={muted}
            {...input}
            secureTextEntry={hidden}
            style={s.rowInput}
          />
          <Pressable
            onPress={() => setHidden((v) => !v)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
          >
            <Text style={s.show}>{hidden ? "Show" : "Hide"}</Text>
          </Pressable>
        </View>
      ) : (
        <TextInput
          autoCapitalize="none"
          autoComplete="off"
          importantForAutofill="no"
          placeholderTextColor={muted}
          {...input}
          style={box}
        />
      )}
      {error ? <Text style={s.errorText}>{error}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  busy,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [
        s.button,
        s.primary,
        (pressed || busy) && s.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color="#15130D" />
      ) : (
        <Text style={s.primaryText}>{label}</Text>
      )}
    </Pressable>
  );
}

export function TextButton({
  label,
  onPress,
  disabled,
  muted: dim,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  muted?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      style={s.textButton}
    >
      <Text style={[s.textButtonLabel, (disabled || dim) && { color: muted }]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function InfoText({ children }: { children: ReactNode }) {
  return <Text style={s.info}>{children}</Text>;
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: "#0F1013" },
  content: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 40 },
  centered: { justifyContent: "center" },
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
  subtitle: {
    color: muted,
    fontSize: 13.5,
    marginTop: 14,
    textAlign: "center",
    paddingHorizontal: 10,
  },
  label: { color: muted, fontSize: 11.5, marginBottom: 7 },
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
  row: { flexDirection: "row", alignItems: "center" },
  rowInput: { flex: 1, color: "#ECEDEF", fontSize: 14, height: "100%" },
  show: { color: "#ECEDEF", fontSize: 12.5, fontWeight: "500" },
  button: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#E2B659" },
  primaryText: { color: "#15130D", fontSize: 14, fontWeight: "500" },
  pressed: { opacity: 0.7 },
  textButton: { alignSelf: "center", paddingVertical: 12 },
  textButtonLabel: { color: "#E2B659", fontSize: 13 },
  info: { color: muted, fontSize: 12.5, textAlign: "center", marginTop: 12 },
  spacer: { flex: 1, minHeight: 24 },
});
