import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";

type Props = {
  onPress: () => Promise<void>;
  primary?: boolean; // gold filled button
  style?: StyleProp<ViewStyle>;
};

export default function GoogleButton({ onPress, primary, style }: Props) {
  const [busy, setBusy] = useState(false);
  const color = primary ? "#15130D" : "#ECEDEF";

  const press = async () => {
    setBusy(true);
    try {
      await onPress();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      disabled={busy}
      style={({ pressed }) => [
        s.button,
        primary && s.primary,
        style,
        (pressed || busy) && { opacity: 0.7 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          <Ionicons name="logo-google" size={18} color={color} />
          <Text style={[s.text, { color }]}>Continue with Google</Text>
        </>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  button: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2C33",
    backgroundColor: "#1A1B20",
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#E2B659", borderColor: "#E2B659" },
  text: { fontSize: 14, fontWeight: "500" },
});
