import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { loadPassage, prettyRef } from "../lib/bible";
import {
  listSavedVerses,
  removeSavedVerse,
  SavedVerse,
  saveVerse,
  verseId,
} from "../lib/localStore";
import { stripMarkers } from "./VerseText";
import { TOPICS, versesForTopic } from "./verseTopics";
import { verses as library } from "./verses";

const c = {
  bg: "#0F1013",
  card: "#1A1B20",
  border: "#2A2C33",
  text: "#ECEDEF",
  muted: "#8E9099",
  gold: "#E2B659",
};

export type VerseChoice = { ref: string; text: string; translation: string };
type Item = VerseChoice & { id: string };

const CHIPS = ["Saved", ...TOPICS];

const toItem = (ref: string, text: string): Item => {
  const r = prettyRef(ref);
  return {
    ref: r,
    text: stripMarkers(text),
    translation: "kjv",
    id: verseId(r, "kjv"),
  };
};

// Search the verse list by reference, wording or topic name.
function searchLibrary(q: string): Item[] {
  const query = q.replace(/[–—]/g, "-").toLowerCase();
  const topicHits = TOPICS.filter(
    (t) => query.length >= 3 && t.toLowerCase().startsWith(query),
  ).flatMap((t) => versesForTopic(t));
  const direct = library.filter(
    (v) =>
      v.ref.toLowerCase().includes(query) ||
      stripMarkers(v.text).toLowerCase().includes(query),
  );
  const seen = new Set<string>();
  return [...topicHits, ...direct]
    .filter((v) => !seen.has(v.ref) && !!seen.add(v.ref))
    .map((v) => toItem(v.ref, v.text));
}

type Props = {
  owner: string; // "guest" or the account id
  onWriteSoap: (verse: VerseChoice) => void;
};

export default function VersesScreen({ owner, onWriteSoap }: Props) {
  const insets = useSafeAreaInsets();
  const [chip, setChip] = useState<string>("Saved");
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState<SavedVerse[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [lookup, setLookup] = useState<Item | "loading" | "none" | null>(null);

  useEffect(() => {
    listSavedVerses(owner).then(setSaved);
  }, [owner]);

  const q = query.trim();

  // Not in the verse list but it looks like a reference (John 3:16)? Look it up.
  useEffect(() => {
    setLookup(null);
    if (!q || searchLibrary(q).length > 0 || !/\d+:\d+/.test(q)) return;
    setLookup("loading");
    const timer = setTimeout(() => {
      loadPassage(q, "kjv")
        .then((r) => setLookup(toItem(r.reference, r.text)))
        .catch(() => setLookup("none"));
    }, 600);
    return () => clearTimeout(timer);
  }, [q]);

  const isSaved = (id: string) => saved.some((v) => v.id === id);
  const toggleSave = async (item: Item) => {
    if (isSaved(item.id)) {
      await removeSavedVerse(owner, item.id);
    } else {
      await saveVerse(owner, {
        ref: item.ref,
        text: item.text,
        translation: item.translation,
      });
    }
    setSaved(await listSavedVerses(owner));
  };

  let items: Item[];
  if (q) {
    const found = searchLibrary(q);
    items =
      found.length > 0
        ? found
        : lookup && typeof lookup === "object"
          ? [lookup]
          : [];
  } else if (chip === "Saved") {
    items = saved.map((v) => ({
      ref: v.ref,
      text: v.text,
      translation: v.translation,
      id: v.id,
    }));
  } else {
    items = versesForTopic(chip as (typeof TOPICS)[number]).map((v) =>
      toItem(v.ref, v.text),
    );
  }

  let emptyMessage = "";
  if (items.length === 0) {
    if (q && lookup === "loading") emptyMessage = "Looking it up…";
    else if (q)
      emptyMessage = "No verses found. Try a reference like John 3:16.";
    else
      emptyMessage =
        "No saved verses yet. Tap the bookmark on any verse to save it.";
  }

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={s.title}>Verses</Text>

        <TextInput
          style={s.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search a verse or topic"
          placeholderTextColor={c.muted}
          autoCapitalize="none"
          returnKeyType="search"
        />

        <View style={s.chips}>
          {CHIPS.map((name) => {
            const on = name === chip && !q;
            return (
              <Pressable
                key={name}
                onPress={() => {
                  setChip(name);
                  setQuery("");
                }}
                style={[s.chip, on && s.chipOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[s.chipText, on && { color: c.gold }]}>
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {items.map((item) => {
          const marked = isSaved(item.id);
          const expanded = open === item.id;
          return (
            <View key={item.id} style={s.card}>
              <View style={s.rowBetween}>
                <Text style={s.cardTitle}>
                  {item.ref} · {item.translation.toUpperCase()}
                </Text>
                <Pressable
                  onPress={() => toggleSave(item)}
                  hitSlop={12}
                  accessibilityRole="button"
                  accessibilityLabel={
                    marked ? "Remove from saved" : "Save verse"
                  }
                >
                  <Ionicons
                    name={marked ? "bookmark" : "bookmark-outline"}
                    size={18}
                    color={marked ? c.gold : c.muted}
                  />
                </Pressable>
              </View>
              <Pressable onPress={() => setOpen(expanded ? null : item.id)}>
                <Text style={s.verse} numberOfLines={expanded ? undefined : 3}>
                  {item.text}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onWriteSoap(item)}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Text style={s.link}>Write SOAP</Text>
              </Pressable>
            </View>
          );
        })}

        {emptyMessage ? <Text style={s.empty}>{emptyMessage}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 20, gap: 14 },
  title: { color: c.text, fontSize: 28, fontWeight: "700", marginTop: 10 },
  search: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 48,
    color: c.text,
    fontSize: 15,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: c.bg,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  chipOn: { borderColor: c.gold },
  chipText: { color: c.text, fontSize: 13 },
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: { color: c.text, fontSize: 16, fontWeight: "500" },
  verse: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  link: { color: c.gold, fontSize: 13.5, marginTop: 8 },
  empty: {
    color: c.muted,
    fontSize: 13.5,
    textAlign: "center",
    paddingTop: 40,
  },
});
