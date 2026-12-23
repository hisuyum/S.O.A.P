import { useState } from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import AuthLayout, { Field, PrimaryButton } from "./AuthLayout";

type Props = {
  initialName?: string; // name saved from an earlier guest session
  onContinue: (name: string) => void;
  onBack: () => void;
};

export default function GuestNameScreen({
  initialName,
  onContinue,
  onBack,
}: Props) {
  const [name, setName] = useState(initialName ?? "");
  const [error, setError] = useState<string>();

  const submit = () => {
    const value = name.trim();
    if (!value) {
      setError("Please enter a name.");
      return;
    }
    onContinue(value);
  };

  return (
    <AuthLayout
      centered
      title="Enter your guest name"
      subtitle="Use a first name or nickname to get started."
    >
      <Field
        label="Guest name"
        value={name}
        onChangeText={(v) => {
          setName(v);
          setError(undefined);
        }}
        placeholder="Enter your name"
        autoCapitalize="words"
        maxLength={30}
        returnKeyType="done"
        onSubmitEditing={submit}
        error={error}
      />

      <Text style={s.note}>Guest entries stay on this device only.</Text>

      <PrimaryButton label="Continue" onPress={submit} />

      <Pressable
        accessibilityRole="button"
        onPress={onBack}
        style={({ pressed }) => [s.back, pressed && { opacity: 0.7 }]}
      >
        <Text style={s.backText}>Back</Text>
      </Pressable>
    </AuthLayout>
  );
}

const s = StyleSheet.create({
  note: { color: "#8E9099", fontSize: 11.5, marginTop: -6, marginBottom: 20 },
  back: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#2A2C33",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 14,
  },
  backText: { color: "#ECEDEF", fontSize: 14, fontWeight: "500" },
});
