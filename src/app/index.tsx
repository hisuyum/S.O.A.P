import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import GuestNameScreen from "../components/GuessNameScreen";
import LoadingScreen from "../components/LoadingScreen";
import MainApp from "../components/MainApp";
import WelcomeScreen from "../components/WelcomeScreen";
import { signInWithGoogle } from "../lib/googleSignIn";
import { supabase } from "../lib/supabase";

type Step = "loading" | "welcome" | "guestName" | "home";

export default function Index() {
  const [step, setStep] = useState<Step>("loading");
  const [guestName, setGuestName] = useState("");

  // Skip the welcome screen if the user is already signed in.
  const hasSession = useRef(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      hasSession.current = !!data.session;
    });
  }, []);
  const finishLoading = useCallback(
    () => setStep(hasSession.current ? "home" : "welcome"),
    [],
  );

  // Google opens a browser window; false means the user closed it.
  const handleGoogle = async () => {
    try {
      const signedIn = await signInWithGoogle();
      if (signedIn) {
        setGuestName("");
        setStep("home");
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
    return (
      <WelcomeScreen
        onGoogle={handleGoogle}
        onGuest={() => setStep("guestName")}
      />
    );
  }

  if (step === "guestName") {
    return (
      <GuestNameScreen
        onContinue={(name) => {
          setGuestName(name);
          setStep("home");
        }}
        onBack={() => setStep("welcome")}
      />
    );
  }

  return <MainApp guestName={guestName} onLogout={() => setStep("welcome")} />;
}
