import { Ionicons } from "@expo/vector-icons";
import { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PressableScale from "./PressableScale";

export type Tab = "home" | "journal" | "new" | "verses" | "me";

type IconName = ComponentProps<typeof Ionicons>["name"];

const tabs: { key: Tab; label: string; icon: IconName }[] = [
  { key: "home", label: "Home", icon: "home-outline" },
  { key: "journal", label: "Journal", icon: "book-outline" },
  { key: "new", label: "New", icon: "add-circle-outline" },
  { key: "verses", label: "Verses", icon: "bookmark-outline" },
  { key: "me", label: "Me", icon: "person-outline" },
];

type Props = { active: Tab; onChange: (tab: Tab) => void };

export default function TabBar({ active, onChange }: Props) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[s.bar, { bottom: insets.bottom + 12 }]}>
      {tabs.map((tab) => {
        const selected = tab.key === active;
        const color = selected ? "#E2B659" : "#8E9099";
        return (
          <PressableScale
            key={tab.key}
            scaleTo={0.9}
            style={s.tab}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
          >
            <Ionicons name={tab.icon} size={22} color={color} />
            <Text style={[s.label, { color }]}>{tab.label}</Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 20,
    right: 20,
    flexDirection: "row",
    paddingVertical: 12,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: "#2A2C33",
    backgroundColor: "#1A1B20",
    elevation: 8,
  },
  tab: { flex: 1, alignItems: "center", gap: 5 },
  label: { fontSize: 10 },
});
