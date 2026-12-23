import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useState } from "react";
import { Alert } from "react-native";
import GuestNameScreen from "../components/GuessNameScreen";
import LoadingScreen from "../components/LoadingScreen";
import MainApp from "../components/MainApp";
import OnboardingScreen from "../components/OnboardingScreen";
import type { Tab } from "../components/TabBar";
import WelcomeScreen from "../components/WelcomeScreen";
import { signInWithGoogle } from "../lib/googleSignIn";
import { getGuest, saveGuest, setGuestActive } from "../lib/localStore";
import { supabase } from "../lib/supabase";

type Step = "loading" | "welcome" | "guestName" | "onboarding" | "home";

// Set to true while testing to see the intro every time you open the app.
const FORCE_ONBOARDING = false;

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

  // Skip the welcome screen if the user is already signed in.
  const finishLoading = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
      // A returning guest goes straight back to their own journal.
      const guest = await getGuest();
      if (guest.active && guest.name) {
        setGuestName(guest.name);
        setStep((await hasSeenOnboarding()) ? "home" : "onboarding");
      } else {
        setStep("welcome");
      }
      return;
    }
    // Signed in (including right after Google sign-in): show the intro once.
    setStep((await hasSeenOnboarding()) ? "home" : "onboarding");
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
    setStep("welcome");
  };

  // Google opens a browser window; false means the user closed it.
  const handleGoogle = async () => {
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        await setGuestActive(false);
        setGuestName("");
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
    return <LoadingScreen onFinish={finishLoading} />;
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
      guestName={guestName}
      initialTab={startTab}
      onLogout={leaveToWelcome}
    />
  );
}
