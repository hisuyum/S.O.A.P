import { useEffect, useState } from "react";
import { Alert, BackHandler, StyleSheet, Text, View } from "react-native";
import { supabase } from "../lib/supabase";
import AccountScreen from "./AccountScreen";
import HomeScreen from "./HomeScreen";
import ProfileScreen from "./ProfileScreen";
import TabBar, { Tab } from "./TabBar";

const titles: Record<Tab, string> = {
  home: "Home",
  journal: "Journal",
  new: "New devotion",
  verses: "Verses",
  me: "Me",
};

type Props = {
  guestName: string; // name typed on the guest screen ("" if signed in)
  onLogout: () => void;
};

export default function MainApp({ guestName, onLogout }: Props) {
  const [tab, setTab] = useState<Tab>("home");
  const [showAccount, setShowAccount] = useState(false);
  const [name, setName] = useState(guestName || "Guest");
  const [email, setEmail] = useState<string | null>(null); // null = guest

  // Use the details saved at sign-up; guests have no account.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (!user) return;
      setEmail(user.email ?? null);
      const saved = user.user_metadata?.name;
      if (typeof saved === "string" && saved) setName(saved);
    });
  }, []);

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

  if (showAccount) {
    return (
      <AccountScreen
        email={email}
        onBack={() => setShowAccount(false)}
        onLogout={confirmLogout}
      />
    );
  }

  return (
    <View style={s.root}>
      {tab === "home" && <HomeScreen name={name} />}
      {tab === "me" && (
        <ProfileScreen name={name} onAccount={() => setShowAccount(true)} />
      )}
      {tab !== "home" && tab !== "me" && (
        <View style={s.placeholder}>
          <Text style={s.placeholderTitle}>{titles[tab]}</Text>
          <Text style={s.placeholderText}>Coming soon</Text>
        </View>
      )}
      <TabBar active={tab} onChange={setTab} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0F1013" },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  placeholderTitle: { color: "#ECEDEF", fontSize: 22, fontWeight: "700" },
  placeholderText: { color: "#8E9099", fontSize: 13.5, marginTop: 8 },
});
