import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Alert, BackHandler, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import type { TranslationId } from "../lib/bible";
import {
  countGuestEntries,
  deleteGuestData,
  Entry,
  getDraft,
  listEntries,
  moveGuestEntriesTo,
} from "../lib/localStore";
import { removePhoto } from "../lib/profilePhoto";
import { supabase } from "../lib/supabase";
import AccountScreen from "./AccountScreen";
import DevotionFlow from "./DevotionFlow";
import HomeScreen from "./HomeScreen";
import JournalScreen from "./JournalScreen";
import NewScreen, { StartOption } from "./NewScreen";
import ProfileScreen from "./ProfileScreen";
import TabBar, { Tab } from "./TabBar";
import { useStreak } from "./useStreak";
import VersesScreen from "./VersesScreen";

const titles: Record<Tab, string> = {
  home: "Home",
  journal: "Journal",
  new: "New devotion",
  verses: "Verses",
  me: "Me",
};

// Everything the loading screen already fetched, so Home shows up complete.
export type Boot = {
  owner: string; // "guest" or the account id
  name: string;
  email: string | null; // null = guest
  googlePhoto: string | null;
  recent: Entry | null;
  draft: { passage: string; step: number } | null;
};

type Props = {
  boot?: Boot;
  guestName: string; // name typed on the guest screen ("" if signed in)
  initialTab?: Tab; // which tab to open first
  onLogout: () => void;
};

export default function MainApp({
  boot,
  guestName,
  initialTab,
  onLogout,
}: Props) {
  const [tab, setTab] = useState<Tab>(initialTab ?? "home");
  const [showAccount, setShowAccount] = useState(false);
  const [name, setName] = useState(boot?.name ?? (guestName || "Guest"));
  const [email, setEmail] = useState<string | null>(boot ? boot.email : null); // null = guest
  const [owner, setOwner] = useState(boot?.owner ?? "guest");
  const [checked, setChecked] = useState(!!boot); // session lookup finished
  const [googlePhoto, setGooglePhoto] = useState<string | null>(
    boot?.googlePhoto ?? null,
  );

  // First time a signed-in user opens the app with guest entries on this
  // phone, ask once whether to move them into the account.
  const offerToMoveGuestEntries = async (userId: string) => {
    const key = `movePrompted:${userId}`;
    if (await AsyncStorage.getItem(key)) return;
    const count = await countGuestEntries();
    if (count === 0) return;
    await AsyncStorage.setItem(key, "1");
    Alert.alert(
      "Move your guest entries?",
      `You have ${count} ${count === 1 ? "entry" : "entries"} written as a guest on this phone. Move ${count === 1 ? "it" : "them"} into your account?`,
      [
        { text: "Keep separate", style: "cancel" },
        { text: "Move", onPress: () => moveGuestEntriesTo(userId) },
      ],
    );
  };

  // Use the details saved at sign-up; guests have no account.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (!user) {
        setChecked(true);
        return;
      }
      setChecked(true);
      setEmail(user.email ?? null);
      const saved = user.user_metadata?.name ?? user.user_metadata?.full_name;
      if (typeof saved === "string" && saved) setName(saved);
      setOwner(user.id);
      const meta = user.user_metadata ?? {};
      const picture = meta.avatar_url ?? meta.picture; // set by Google sign-in
      if (typeof picture === "string" && picture) setGooglePhoto(picture);
      offerToMoveGuestEntries(user.id);
    });
  }, []);

  // From onboarding ("Start my first SOAP") we open the flow on today's verse.
  const [flow, setFlow] = useState<StartOption | null>(
    initialTab === "new" ? "verse" : null,
  );
  const [recent, setRecent] = useState<Entry | null>(boot?.recent ?? null);
  const [prefill, setPrefill] = useState<{
    passage: string;
    text: string;
    translation: TranslationId;
  } | null>(null);
  const [draft, setDraft] = useState<{ passage: string; step: number } | null>(
    boot?.draft ?? null,
  );

  // Unfinished devotion for "Continue draft" (step shown is 1-based).
  const refreshDraft = async () => {
    const [saved, list] = await Promise.all([
      getDraft(owner),
      listEntries(owner),
    ]);
    setRecent(list[0] ?? null);
    setDraft(
      saved
        ? { passage: saved.passage || "Untitled passage", step: saved.step + 1 }
        : null,
    );
  };
  useEffect(() => {
    if (checked) refreshDraft();
  }, [checked, owner, tab]);

  // Wait until we know who is using the app before counting the day.
  const { streak, week, loaded } = useStreak(checked ? owner : null);

  // Android back button closes the account screen instead of the app.
  useEffect(() => {
    if (!showAccount) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      setShowAccount(false);
      return true;
    });
    return () => sub.remove();
  }, [showAccount]);

  const logout = async () => {
    if (email === null) {
      onLogout(); // guest: nothing to sign out of
      return;
    }
    // "local" signs out this device only, not the user's other devices.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      Alert.alert("Couldn't log out", error.message);
      return;
    }
    onLogout();
  };

  const confirmLogout = () =>
    new Promise<void>((resolve) => {
      if (email === null) {
        logout().finally(resolve);
        return;
      }
      Alert.alert("Log out?", "You can log back in any time.", [
        { text: "Cancel", style: "cancel", onPress: () => resolve() },
        {
          text: "Log out",
          style: "destructive",
          onPress: () => logout().finally(resolve),
        },
      ]);
    });

  const startDevotion = (option: StartOption) => {
    if (option === "plan") {
      Alert.alert("Coming soon", "Reading plans are not ready yet.");
      return;
    }
    setPrefill(null);
    setFlow(option);
  };

  // "Write SOAP" on a saved verse: open the flow already on that verse.
  const startFromVerse = (v: {
    ref: string;
    text: string;
    translation: string;
  }) => {
    setPrefill({
      passage: v.ref,
      text: v.text,
      translation: v.translation as TranslationId,
    });
    setFlow("verse");
  };

  const confirmDeleteGuestData = () =>
    Alert.alert(
      "Delete guest data?",
      "This removes your guest name and every entry written as a guest on this phone. It can't be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await deleteGuestData();
            await removePhoto("guest");
            onLogout();
          },
        },
      ],
    );

  if (flow) {
    return (
      <DevotionFlow
        owner={owner}
        start={flow}
        prefill={prefill ?? undefined}
        onClose={() => {
          setFlow(null);
          refreshDraft();
        }}
        onSaved={() => {
          setFlow(null);
          setTab("home");
          refreshDraft();
        }}
      />
    );
  }

  if (showAccount) {
    return (
      <AccountScreen
        email={email}
        onBack={() => setShowAccount(false)}
        onLogout={confirmLogout}
        onDeleteGuestData={email === null ? confirmDeleteGuestData : undefined}
      />
    );
  }

  return (
    <View style={s.root}>
      <Animated.View key={tab} entering={FadeIn.duration(180)} style={s.fill}>
        {tab === "home" && (
          <HomeScreen
            name={name}
            owner={owner}
            streak={streak}
            streakLoaded={loaded}
            onWriteSoap={() => startDevotion("verse")}
            onStartNew={() => setTab("new")}
            draft={draft}
            onContinueDraft={() => startDevotion("draft")}
            recent={recent}
            onOpenRecent={() => setTab("journal")}
          />
        )}
        {tab === "me" && (
          <ProfileScreen
            name={name}
            owner={owner}
            googlePhoto={googlePhoto}
            streak={streak}
            week={week}
            streakLoaded={loaded}
            onAccount={() => setShowAccount(true)}
          />
        )}
        {tab === "new" && <NewScreen onSelect={startDevotion} draft={draft} />}
        {tab === "journal" && (
          <JournalScreen
            owner={owner}
            onOpenDraft={() => startDevotion("draft")}
          />
        )}
        {tab === "verses" && (
          <VersesScreen owner={owner} onWriteSoap={startFromVerse} />
        )}
      </Animated.View>
      <TabBar active={tab} onChange={setTab} />
    </View>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  root: { flex: 1, backgroundColor: "#0F1013" },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  placeholderTitle: { color: "#ECEDEF", fontSize: 22, fontWeight: "700" },
  placeholderText: { color: "#8E9099", fontSize: 13.5, marginTop: 8 },
});
