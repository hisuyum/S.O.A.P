import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { useVerseOfTheDay } from "./useVerseOfTheDay";

export type StartOption = "verse" | "passage" | "plan" | "draft";

type Props = {
  onSelect: (option: StartOption) => void;
  // Shown only when there is an unfinished devotion.
  draft?: { passage: string; step: number } | null;
};

function Option({
  title,
  subtitle,
  onPress,
}: {
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}
    >
      <Text style={s.cardTitle}>{title}</Text>
      <Text style={s.cardSubtitle}>{subtitle}</Text>
    </Pressable>
  );
}

export default function NewScreen({ onSelect, draft }: Props) {
  const insets = useSafeAreaInsets();
  const votd = useVerseOfTheDay();

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.title}>New devotion</Text>
        <Text style={s.subtitle}>How would you like to start?</Text>

        <View style={s.list}>
          <Option
            title="Verse of the day"
            subtitle={votd.verse.ref}
            onPress={() => onSelect("verse")}
          />
          <Option
            title="Choose a passage"
            subtitle="Type a book, chapter and verse"
            onPress={() => onSelect("passage")}
          />
          <Option
            title="Reading plan"
            subtitle="Pick up where you left off"
            onPress={() => onSelect("plan")}
          />
          {draft && (
            <Option
              title="Continue draft"
              subtitle={`${draft.passage} · Step ${draft.step} of 4`}
              onPress={() => onSelect("draft")}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0F1013" },
  content: { padding: 20 },
  title: { color: "#ECEDEF", fontSize: 24, fontWeight: "700", marginTop: 10 },
  subtitle: { color: "#8E9099", fontSize: 13.5, marginTop: 8 },
  list: { gap: 12, marginTop: 14 },
  card: {
    backgroundColor: "#1A1B20",
    borderWidth: 1,
    borderColor: "#2A2C33",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 17,
  },
  cardTitle: { color: "#ECEDEF", fontSize: 16, fontWeight: "500" },
  cardSubtitle: { color: "#8E9099", fontSize: 12.5, marginTop: 7 },
});
