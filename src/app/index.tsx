import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import GuestNameScreen from "../components/GuessNameScreen";
import LoadingScreen from "../components/LoadingScreen";
import MainApp, { type Boot } from "../components/MainApp";
import OnboardingScreen from "../components/OnboardingScreen";
import type { Tab } from "../components/TabBar";
import WelcomeScreen from "../components/WelcomeScreen";
import { signInWithGoogle } from "../lib/googleSignIn";
import {
  getDraft,
  getGuest,
  listEntries,
  saveGuest,
  setGuestActive,
} from "../lib/localStore";
import { supabase } from "../lib/supabase";

type Step = "loading" | "welcome" | "guestName" | "onboarding" | "home";

// Set to true while testing to see the intro every time you open the app.
const FORCE_ONBOARDING = true;

async function hasSeenOnboarding() {
  if (FORCE_ONBOARDING) return false;
  try {
    const seen = await AsyncStorage.getItem("onboardingSeen");
    console.log("onboardingSeen flag:", seen);
    return !!seen;
  } catch {
    return true; // if storage fails, don't block the user
  }
}

export default function Index() {
  const [step, setStep] = useState<Step>("loading");
  const [guestName, setGuestName] = useState("");
  const [savedGuestName, setSavedGuestName] = useState("");
  const [startTab, setStartTab] = useState<Tab>("home");

  // What the loading screen shows, and the data it fetched for Home.
  const [loadState, setLoadState] = useState({
    progress: 0.05,
    label: "Starting…",
  });
  const [boot, setBoot] = useState<Boot | undefined>();

  // The real startup work. The bar moves as each step finishes.
  useEffect(() => {
    let cancelled = false;
    const update = (progress: number, label: string) => {
      if (!cancelled) setLoadState({ progress, label });
    };
    const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

    (async () => {
      const started = Date.now();

      update(0.15, "Checking your account…");
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user ?? null;

      update(0.4, user ? "Loading your profile…" : "Checking this phone…");
      const guest = user ? null : await getGuest();
      const isGuest = !user && !!guest?.active && !!guest.name;
      const owner = user ? user.id : isGuest ? "guest" : null;

      let bootData: Boot | undefined;
      if (owner) {
        update(0.65, "Loading your devotions…");
        const [entries, draft] = await Promise.all([
          listEntries(owner),
          getDraft(owner),
        ]);
        const meta = user?.user_metadata ?? {};
        const picture = meta.avatar_url ?? meta.picture;
        const savedName = meta.name ?? meta.full_name;
        bootData = {
          owner,
          name:
            typeof savedName === "string" && savedName
              ? savedName
              : guest?.name || "Guest",
          email: user ? (user.email ?? null) : null,
          googlePhoto: typeof picture === "string" && picture ? picture : null,
          recent: entries[0] ?? null,
          draft: draft
            ? {
                passage: draft.passage || "Untitled passage",
                step: draft.step + 1,
              }
            : null,
        };
      }

      update(0.85, "Almost ready…");
      const seen = owner ? await hasSeenOnboarding() : true;

      // Keep the screen up for a moment so it never just flashes.
      await pause(Math.max(0, 900 - (Date.now() - started)));
      update(1, "Ready");
      await pause(300);
      if (cancelled) return;

      if (bootData) setBoot(bootData);
      if (isGuest && guest) setGuestName(guest.name);
      setStep(!owner ? "welcome" : seen ? "home" : "onboarding");
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // New users see the short intro once; everyone else goes straight home.
  const goHome = async () => {
    setStep((await hasSeenOnboarding()) ? "home" : "onboarding");
  };

  // Pre-fill the name if this phone has been used as a guest before.
  const openGuestName = async () => {
    const guest = await getGuest();
    setSavedGuestName(guest.name);
    setStep("guestName");
  };

  // Leaving to the welcome screen never deletes the guest's entries.
  const leaveToWelcome = async () => {
    await setGuestActive(false);
    setGuestName("");
    setBoot(undefined);
    setStep("welcome");
  };

  // Google opens a browser window; false means the user closed it.
  const handleGoogle = async () => {
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        await setGuestActive(false);
        setGuestName("");
        setBoot(undefined);
        goHome();
      }
    } catch (e) {
      Alert.alert(
        "Couldn't sign in with Google",
        e instanceof Error ? e.message : "Please try again.",
      );
    }
  };

  if (step === "loading") {
    return (
      <LoadingScreen progress={loadState.progress} label={loadState.label} />
    );
  }

  if (step === "welcome") {
    return <WelcomeScreen onGoogle={handleGoogle} onGuest={openGuestName} />;
  }

  if (step === "guestName") {
    return (
      <GuestNameScreen
        initialName={savedGuestName}
        onContinue={async (name) => {
          await saveGuest(name);
          setGuestName(name);
          setBoot(undefined);
          goHome();
        }}
        onBack={() => setStep("welcome")}
      />
    );
  }

  if (step === "onboarding") {
    return (
      <OnboardingScreen
        onFinish={(startFirst) => {
          setStartTab(startFirst ? "new" : "home");
          setStep("home");
        }}
      />
    );
  }

  return (
    <MainApp
      boot={boot}
      guestName={guestName}
      initialTab={startTab}
      onLogout={leaveToWelcome}
    />
  );
}
