import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Props = {
  email: string | null; // null = guest
  onBack: () => void;
  onLogout: () => Promise<void>;
  onDeleteGuestData?: () => void; // guests only
};

export default function AccountScreen({
  email,
  onBack,
  onLogout,
  onDeleteGuestData,
}: Props) {
  const [busy, setBusy] = useState(false);
  const isGuest = email === null;

  const press = async () => {
    setBusy(true);
    try {
      await onLogout();
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={24} color="#ECEDEF" />
        </Pressable>
        <Text style={s.title}>Account and backup</Text>
      </View>

      <View style={s.content}>
        <View style={s.card}>
          <Text style={s.label}>{isGuest ? "GUEST" : "SIGNED IN AS"}</Text>
          <Text style={s.value}>
            {isGuest
              ? "You're using the app as a guest. Entries stay on this device only, and they stay here when you sign in or out. Deleting them can't be undone."
              : email}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={press}
          disabled={busy}
          style={({ pressed }) => [
            s.button,
            isGuest ? s.primary : s.danger,
            (pressed || busy) && { opacity: 0.7 },
          ]}
        >
          {busy ? (
            <ActivityIndicator color={isGuest ? "#15130D" : "#E5645B"} />
          ) : (
            <Text style={isGuest ? s.primaryText : s.dangerText}>
              {isGuest ? "Go to sign in" : "Log out"}
            </Text>
          )}
        </Pressable>

        {isGuest && onDeleteGuestData && (
          <Pressable
            accessibilityRole="button"
            onPress={onDeleteGuestData}
            style={({ pressed }) => [
              s.button,
              s.danger,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={s.dangerText}>Delete my guest data</Text>
          </Pressable>
        )}
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0F1013" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  title: { color: "#ECEDEF", fontSize: 18, fontWeight: "700" },
  content: { padding: 20, gap: 15 },
  card: {
    backgroundColor: "#1A1B20",
    borderWidth: 1,
    borderColor: "#2A2C33",
    borderRadius: 16,
    padding: 14,
  },
  label: { color: "#8E9099", fontSize: 11.5 },
  value: { color: "#ECEDEF", fontSize: 14, lineHeight: 20, marginTop: 8 },
  button: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: "#E2B659" },
  primaryText: { color: "#15130D", fontSize: 14, fontWeight: "500" },
  danger: { borderWidth: 1, borderColor: "#E5645B" },
  dangerText: { color: "#E5645B", fontSize: 14, fontWeight: "500" },
});
