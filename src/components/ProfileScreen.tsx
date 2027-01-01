import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useEffect, useState } from "react";
import {
  Alert,
  AlertButton,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { choosePhoto, getPhoto, removePhoto } from "../lib/profilePhoto";
import {
  disableDailyReminder,
  enableDailyReminder,
  getReminderTime,
  REMINDER_TIMES,
} from "../lib/reminders";

const c = {
  bg: "#0F1013",
  card: "#1A1B20",
  border: "#2A2C33",
  text: "#ECEDEF",
  muted: "#8E9099",
  gold: "#E2B659",
  onGold: "#15130D",
};

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const THEMES = ["Dark", "Light", "System"] as const;
type Theme = (typeof THEMES)[number];

type Prefs = {
  daily: boolean;
  verse: boolean;
  prompts: boolean;
};

type Props = {
  name: string;
  owner: string;
  streak: number;
  week: boolean[];
  streakLoaded: boolean;
  googlePhoto?: string | null;
  onExport?: () => void;
  onAccount?: () => void;
};

function Card({ children }: { children: ReactNode }) {
  return <View style={s.card}>{children}</View>;
}

function CheckRow({
  label,
  checked,
  onPress,
}: {
  label: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={s.checkRow}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <Text style={s.rowText}>{label}</Text>

      <View style={[s.box, checked && s.boxChecked]}>
        {checked && <Ionicons name="checkmark" size={16} color={c.onGold} />}
      </View>
    </Pressable>
  );
}

function NavRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [s.card, s.navRow, pressed && { opacity: 0.7 }]}
    >
      <Text style={s.rowText}>{label}</Text>

      {value ? (
        <Text style={s.value}>{value}</Text>
      ) : (
        <Ionicons name="chevron-forward" size={18} color={c.muted} />
      )}
    </Pressable>
  );
}

export default function ProfileScreen({
  name,
  owner,
  streak,
  week,
  streakLoaded,
  googlePhoto,
  onExport,
  onAccount,
}: Props) {
  const insets = useSafeAreaInsets();

  // Profile photo
  const [custom, setCustom] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    getPhoto(owner).then(setCustom);
  }, [owner]);

  const photo = custom ?? googlePhoto ?? null;

  useEffect(() => setBroken(false), [photo]);

  const choose = async () => {
    try {
      const uri = await choosePhoto(owner);
      if (uri) setCustom(uri);
    } catch {
      Alert.alert(
        "Couldn't open your photos",
        "The photo picker may be missing from this build. Rebuild the app, then try again.",
      );
    }
  };

  const remove = async () => {
    await removePhoto(owner);
    setCustom(null);
  };

  const editPhoto = () => {
    const buttons: AlertButton[] = [
      { text: "Choose a photo", onPress: choose },
    ];

    if (custom) {
      buttons.push({
        text: "Remove my photo",
        style: "destructive",
        onPress: remove,
      });
    }

    buttons.push({ text: "Cancel", style: "cancel" });

    Alert.alert(
      "Profile photo",
      googlePhoto && !custom
        ? "Your Google photo is shown until you choose another."
        : undefined,
      buttons,
    );
  };

  // Appearance and preferences
  const [theme, setTheme] = useState<Theme>("Dark");

  const [prefs, setPrefs] = useState<Prefs>({
    daily: true,
    verse: true,
    prompts: true,
  });

  // Daily reminder: a real notification, scheduled when it is turned on.
  const [reminderTime, setReminderTime] = useState<string | null>(null);
  useEffect(() => {
    getReminderTime().then(setReminderTime);
  }, []);
  const toggleDaily = async () => {
    if (reminderTime) {
      await disableDailyReminder();
      setReminderTime(null);
      return;
    }
    const time = "6:30 AM";
    if (await enableDailyReminder(time)) {
      setReminderTime(time);
    } else {
      Alert.alert(
        "Notifications are off",
        "Allow notifications for S.O.A.P in your phone's settings to get a daily reminder.",
      );
    }
  };
  const changeTime = async (time: string) => {
    if (await enableDailyReminder(time)) setReminderTime(time);
  };

  const toggle = (key: keyof Prefs) =>
    setPrefs((p) => ({ ...p, [key]: !p[key] }));

  return (
    <SafeAreaView style={s.screen} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={[
          s.content,
          { paddingBottom: insets.bottom + 100 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* PROFILE HEADER */}
        <View style={s.header}>
          <Pressable
            onPress={editPhoto}
            style={s.avatarWrap}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            <View style={s.avatar}>
              {photo && !broken ? (
                <Image
                  source={{ uri: photo }}
                  style={s.avatarImg}
                  onError={() => setBroken(true)}
                />
              ) : (
                <Text style={s.initial}>
                  {name.trim().charAt(0).toUpperCase() || "?"}
                </Text>
              )}
            </View>

            <View style={s.badge}>
              <Ionicons name="camera" size={12} color={c.onGold} />
            </View>
          </Pressable>

          <View style={s.profileInfo}>
            <Text style={s.name}>{name}</Text>

            {streakLoaded && (
              <Text style={s.streak}>
                Streak · {streak} {streak === 1 ? "day" : "days"}
              </Text>
            )}
          </View>
        </View>

        {/* THIS WEEK */}
        <Card>
          <Text style={s.label}>THIS WEEK</Text>

          <View style={s.week}>
            {DAYS.map((day, i) => {
              const active = week[i];

              return (
                <View key={i} style={[s.day, active && s.dayActive]}>
                  <Text style={[s.dayText, active && { color: c.gold }]}>
                    {day}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* APPEARANCE */}
        <Card>
          <Text style={s.label}>APPEARANCE</Text>

          <View style={s.themes}>
            {THEMES.map((option) => {
              const selected = option === theme;

              return (
                <Pressable
                  key={option}
                  onPress={() => setTheme(option)}
                  style={[s.pill, selected && s.pillSelected]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                >
                  <Text style={[s.pillText, selected && { color: c.gold }]}>
                    {option}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* NOTIFICATIONS AND PREFERENCES */}
        <Card>
          <CheckRow
            label={`Daily SOAP reminder${reminderTime ? ` · ${reminderTime}` : ""}`}
            checked={reminderTime !== null}
            onPress={toggleDaily}
          />

          {reminderTime && (
            <View style={s.timeRow}>
              {REMINDER_TIMES.map((time) => {
                const on = time === reminderTime;
                return (
                  <Pressable
                    key={time}
                    onPress={() => changeTime(time)}
                    style={[s.timeChip, on && s.timeChipOn]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[s.timeChipText, on && { color: c.gold }]}>
                      {time}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <CheckRow
            label="Verse of the day · 6:00 AM"
            checked={prefs.verse}
            onPress={() => toggle("verse")}
          />

          <CheckRow
            label="Show guiding prompts"
            checked={prefs.prompts}
            onPress={() => toggle("prompts")}
          />
        </Card>

        {/* SETTINGS */}
        <NavRow label="Bible translation" value="KJV" />

        <NavRow label="Export my journal" onPress={onExport ?? (() => {})} />

        <NavRow label="Account and backup" onPress={onAccount ?? (() => {})} />
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  timeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingBottom: 10,
  },
  timeChip: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  timeChipOn: { borderColor: c.gold },
  timeChipText: { color: c.text, fontSize: 12.5 },
  screen: {
    flex: 1,
    backgroundColor: c.bg,
  },

  content: {
    padding: 20,
    gap: 15,
  },

  // PROFILE HEADER
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 4,
  },

  avatarWrap: {
    width: 64,
    height: 64,
    flexShrink: 0,
  },

  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  avatarImg: {
    width: "100%",
    height: "100%",
  },

  initial: {
    color: c.gold,
    fontSize: 26,
    fontWeight: "700",
  },

  badge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: c.gold,
    borderWidth: 2,
    borderColor: c.bg,
    alignItems: "center",
    justifyContent: "center",
  },

  // NAME WRAPPING
  profileInfo: {
    flex: 1,
    minWidth: 0,
  },

  name: {
    color: c.text,
    fontSize: 22,
    fontWeight: "700",
    flexShrink: 1,
  },

  streak: {
    color: c.muted,
    fontSize: 12.5,
    marginTop: 4,
  },

  // CARDS
  card: {
    backgroundColor: c.card,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    padding: 14,
  },

  label: {
    color: c.muted,
    fontSize: 11.5,
  },

  // WEEKLY ACTIVITY
  week: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 14,
  },

  day: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },

  dayActive: {
    borderColor: c.gold,
  },

  dayText: {
    color: c.muted,
    fontSize: 12.5,
  },

  // THEMES
  themes: {
    flexDirection: "row",
    gap: 11,
    marginTop: 14,
  },

  pill: {
    flex: 1,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },

  pillSelected: {
    borderColor: c.gold,
  },

  pillText: {
    color: c.text,
    fontSize: 13,
  },

  // CHECKBOXES
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },

  rowText: {
    color: c.text,
    fontSize: 14,
  },

  box: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },

  boxChecked: {
    backgroundColor: c.gold,
    borderColor: c.gold,
  },

  // NAVIGATION ROWS
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 54,
    paddingVertical: 0,
  },

  value: {
    color: c.muted,
    fontSize: 13,
  },
});
