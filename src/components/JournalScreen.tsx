import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Alert,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { FadeInDown } from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import {
  deleteEntry,
  Draft,
  Entry,
  getDraft,
  listEntries,
  updateEntry,
} from "../lib/localStore";
import PressableScale from "./PressableScale";

const c = {
  bg: "#0F1013",
  card: "#1A1B20",
  border: "#2A2C33",
  text: "#ECEDEF",
  soft: "#B6B8BF",
  muted: "#8E9099",
  gold: "#E2B659",
  onGold: "#15130D",
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const dayStart = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

function dateLabel(iso: string) {
  const d = new Date(iso);
  const diff = Math.round((dayStart(new Date()) - dayStart(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

const longDate = (iso: string) => {
  const d = new Date(iso);
  return `${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
};

const filled = (t?: string) => !!t && t.trim().length > 0;
const preview = (e: Entry) =>
  [e.observation, e.application, e.oneThing, e.prayer].find(filled)?.trim() ??
  "";

type Props = {
  owner: string; // "guest" or the account id
  onOpenDraft: () => void;
};

function SoapDots({ entry }: { entry: Entry }) {
  const on = [
    true,
    filled(entry.observation),
    filled(entry.application) || filled(entry.oneThing),
    filled(entry.prayer),
  ];
  return (
    <View style={s.dots}>
      {["S", "O", "A", "P"].map((letter, i) => (
        <View key={letter} style={[s.dot, !on[i] && s.dotOff]}>
          <Text style={[s.dotText, !on[i] && { color: c.muted }]}>
            {letter}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Section({ label, text }: { label: string; text?: string }) {
  if (!filled(text)) return null;
  return (
    <View style={s.section}>
      <Text style={s.sectionLabel}>{label}</Text>
      <Text style={s.sectionText}>{text}</Text>
    </View>
  );
}

export default function JournalScreen({ owner, onOpenDraft }: Props) {
  const insets = useSafeAreaInsets();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all"); // all, drafts, favorites, tag:<name>
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Entry | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listEntries(owner), getDraft(owner)]).then(([list, d]) => {
      if (cancelled) return;
      setEntries(list);
      setDraft(d);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [owner]);

  // Android back button closes the open entry or the search box first.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (selected) {
        setSelected(null);
        return true;
      }
      if (searchOpen) {
        setSearchOpen(false);
        setQuery("");
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [selected, searchOpen]);

  const toggleFavorite = async (entry: Entry) => {
    const favorite = !entry.favorite;
    await updateEntry(entry.id, { favorite });
    const next = { ...entry, favorite };
    setEntries((list) => list.map((e) => (e.id === entry.id ? next : e)));
    setSelected(next);
  };

  const confirmDelete = (entry: Entry) =>
    Alert.alert("Delete this devotion?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteEntry(entry.id);
          setEntries((list) => list.filter((e) => e.id !== entry.id));
          setSelected(null);
        },
      },
    ]);

  if (selected) {
    return (
      <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
        <View style={s.detailBar}>
          <Pressable
            onPress={() => setSelected(null)}
            style={s.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Back to journal"
          >
            <Ionicons name="chevron-back" size={22} color={c.text} />
          </Pressable>
          <View style={s.detailActions}>
            <Pressable
              onPress={() => toggleFavorite(selected)}
              style={s.iconButton}
              accessibilityRole="button"
              accessibilityLabel={
                selected.favorite ? "Remove from favorites" : "Add to favorites"
              }
            >
              <Ionicons
                name={selected.favorite ? "heart" : "heart-outline"}
                size={21}
                color={selected.favorite ? c.gold : c.text}
              />
            </Pressable>
            <Pressable
              onPress={() => confirmDelete(selected)}
              style={s.iconButton}
              accessibilityRole="button"
              accessibilityLabel="Delete devotion"
            >
              <Ionicons name="trash-outline" size={21} color={c.text} />
            </Pressable>
          </View>
        </View>
        <ScrollView
          contentContainerStyle={[
            s.content,
            { paddingBottom: insets.bottom + 40 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={s.detailTitle}>
            {selected.passage || "Untitled passage"}
          </Text>
          <Text style={s.detailDate}>
            {longDate(selected.createdAt)}
            {selected.translation
              ? ` · ${selected.translation.toUpperCase()}`
              : ""}
          </Text>
          <Section label="SCRIPTURE" text={selected.scripture} />
          <Section label="OBSERVATION" text={selected.observation} />
          <Section label="APPLICATION" text={selected.application} />
          <Section label="ONE THING I WILL DO" text={selected.oneThing} />
          <Section label="PRAYER" text={selected.prayer} />
          {(selected.tags ?? []).length > 0 && (
            <View style={[s.chips, { marginTop: 22 }]}>
              {(selected.tags ?? []).map((t) => (
                <View key={t} style={s.tagPill}>
                  <Text style={s.pillText}>#{t}</Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Filter chips: All, Drafts, Favorites, then the most used tags.
  const tagCounts: Record<string, number> = {};
  entries.forEach((e) =>
    (e.tags ?? []).forEach((t) => (tagCounts[t] = (tagCounts[t] ?? 0) + 1)),
  );
  const topTags = Object.keys(tagCounts)
    .sort((a, b) => tagCounts[b] - tagCounts[a] || a.localeCompare(b))
    .slice(0, 3);
  const chips = [
    { id: "all", label: "All" },
    { id: "drafts", label: "Drafts" },
    { id: "favorites", label: "Favorites" },
    ...topTags.map((t) => ({ id: `tag:${t}`, label: t })),
  ];

  const q = query.trim().toLowerCase();
  const matches = (e: Entry) =>
    !q ||
    [
      e.passage,
      e.scripture,
      e.observation,
      e.application,
      e.oneThing,
      e.prayer,
      ...(e.tags ?? []),
    ].some((t) => (t ?? "").toLowerCase().includes(q));
  const shownEntries =
    filter === "drafts"
      ? []
      : entries
          .filter(
            (e) =>
              filter === "all" ||
              (filter === "favorites" && e.favorite) ||
              (filter.startsWith("tag:") &&
                (e.tags ?? []).includes(filter.slice(4))),
          )
          .filter(matches);
  const showDraft =
    !!draft &&
    (filter === "all" || filter === "drafts") &&
    (!q || draft.passage.toLowerCase().includes(q));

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
        <View style={s.headerRow}>
          <Text style={s.title}>Journal</Text>
          <Pressable
            onPress={() => {
              setSearchOpen((o) => !o);
              setQuery("");
            }}
            style={s.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Search"
          >
            <Ionicons
              name={searchOpen ? "close" : "search"}
              size={22}
              color={c.text}
            />
          </Pressable>
        </View>

        {searchOpen && (
          <TextInput
            style={s.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Search passages, notes and tags"
            placeholderTextColor={c.muted}
            autoFocus
            autoCapitalize="none"
          />
        )}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.chipRow}
        >
          {chips.map((chip) => {
            const selectedChip = chip.id === filter;
            return (
              <Pressable
                key={chip.id}
                onPress={() => setFilter(chip.id)}
                style={[s.chip, selectedChip && s.chipOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedChip }}
              >
                <Text style={[s.chipText, selectedChip && { color: c.gold }]}>
                  {chip.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {showDraft && draft && (
          <Pressable
            onPress={onOpenDraft}
            style={({ pressed }) => [s.card, pressed && { opacity: 0.7 }]}
            accessibilityRole="button"
          >
            <View style={s.rowBetween}>
              <Text style={s.cardTitle}>
                {draft.passage || "Untitled passage"}
              </Text>
              <View style={s.pill}>
                <Text style={s.pillText}>Draft</Text>
              </View>
            </View>
            <Text style={[s.small, { marginTop: 12 }]}>
              {dateLabel(draft.updatedAt)} · Step {draft.step + 1} of 4
            </Text>
            <View style={s.progress}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    s.segment,
                    i <= draft.step && { backgroundColor: c.gold },
                  ]}
                />
              ))}
            </View>
          </Pressable>
        )}

        {shownEntries.map((entry, index) => {
          const text = preview(entry);
          const tag = (entry.tags ?? [])[0];
          return (
            <PressableScale
              key={entry.id}
              entering={FadeInDown.delay(Math.min(index, 6) * 45).duration(240)}
              onPress={() => setSelected(entry)}
              style={s.card}
              accessibilityRole="button"
            >
              <View style={s.rowBetween}>
                <Text style={s.cardTitle}>
                  {entry.passage || "Untitled passage"}
                </Text>
                <Text style={s.small}>{dateLabel(entry.createdAt)}</Text>
              </View>
              {text ? (
                <Text style={s.previewText} numberOfLines={2}>
                  {text}
                </Text>
              ) : (
                <View style={{ marginTop: 14, gap: 10 }}>
                  <View style={s.bar} />
                  <View style={[s.bar, { width: "65%" }]} />
                </View>
              )}
              <View style={[s.rowBetween, { marginTop: 14 }]}>
                <SoapDots entry={entry} />
                <View style={s.cardRight}>
                  {entry.favorite && (
                    <Ionicons name="heart" size={16} color={c.gold} />
                  )}
                  {tag ? (
                    <View style={s.pill}>
                      <Text style={s.pillText}>{tag}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </PressableScale>
          );
        })}

        {loaded && !showDraft && shownEntries.length === 0 && (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>
              {entries.length === 0 && !draft
                ? "No devotions yet"
                : "Nothing here"}
            </Text>
            <Text style={s.emptyText}>
              {entries.length === 0 && !draft
                ? "Write one from the New tab and it will show up here."
                : "Try another filter or search."}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.bg },
  content: { padding: 20, gap: 14 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  title: { color: c.text, fontSize: 28, fontWeight: "700" },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  search: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: c.text,
    fontSize: 15,
  },
  chipRow: { gap: 10, paddingVertical: 2 },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: c.card,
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
    padding: 16,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardTitle: {
    color: c.text,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
    paddingRight: 10,
  },
  small: { color: c.muted, fontSize: 12 },
  previewText: { color: c.soft, fontSize: 13.5, lineHeight: 20, marginTop: 12 },
  bar: { height: 8, borderRadius: 4, backgroundColor: c.border },
  pill: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pillText: { color: c.text, fontSize: 12.5 },
  cardRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  progress: { flexDirection: "row", gap: 6, marginTop: 12 },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: c.border },
  dots: { flexDirection: "row", gap: 8 },
  dot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: c.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  dotOff: { backgroundColor: c.border },
  dotText: { color: c.onGold, fontSize: 12, fontWeight: "700" },
  empty: { alignItems: "center", paddingTop: 60, gap: 8 },
  emptyTitle: { color: c.text, fontSize: 17, fontWeight: "600" },
  emptyText: { color: c.muted, fontSize: 13.5, textAlign: "center" },
  detailBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  detailActions: { flexDirection: "row", gap: 10 },
  detailTitle: { color: c.text, fontSize: 26, fontWeight: "700", marginTop: 6 },
  detailDate: { color: c.muted, fontSize: 13, marginTop: -4 },
  section: { marginTop: 14 },
  sectionLabel: { color: c.muted, fontSize: 11.5, marginBottom: 6 },
  sectionText: { color: c.text, fontSize: 15, lineHeight: 23 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tagPill: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
});
