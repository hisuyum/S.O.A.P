import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import ForgotPasswordScreen from "../components/ForgotPasswordScreen";
import GuestNameScreen from "../components/GuessNameScreen";
import LoadingScreen from "../components/LoadingScreen";
import LoginScreen from "../components/LoginScreen";
import MainApp from "../components/MainApp";
import ResetPasswordScreen from "../components/ResetPasswordScreen";
import SignUpScreen from "../components/SignupScreen";
import WelcomeScreen from "../components/WelcomeScreen";
import { supabase } from "../lib/supabase";

type Step =
  | "loading"
  | "welcome"
  | "signup"
  | "login"
  | "guestName"
  | "forgot"
  | "reset"
  | "home";

export default function Index() {
  const [step, setStep] = useState<Step>("loading");
  const [pendingEmail, setPendingEmail] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestFrom, setGuestFrom] = useState<Step>("welcome");

  // Skip the welcome screen if the user is already logged in.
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

  // "Continue as guest" asks for a name first; Back returns to where you were.
  const goGuest = (from: Step) => {
    setGuestFrom(from);
    setStep("guestName");
  };

  // ---- Sign up (no confirmation email) ----
  const handleSignUp = async ({
    name,
    email,
    password,
  }: {
    name: string;
    email: string;
    password: string;
  }) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) {
      Alert.alert("Couldn't create account", error.message);
      return;
    }
    if (!data.session) {
      // Supabase did not log the user in: either the email is already
      // registered, or "Confirm email" is still turned on in the dashboard.
      Alert.alert(
        "Couldn't finish sign-up",
        "This email may already be registered. Try logging in instead.",
      );
      return;
    }
    setGuestName("");
    setStep("home");
  };

  // ---- Log in ----
  const handleLogin = async ({
    email,
    password,
  }: {
    email: string;
    password: string;
  }) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      Alert.alert("Couldn't log in", error.message);
      return;
    }
    setGuestName("");
    setStep("home");
  };

  // ---- Forgot / reset password (still uses an emailed code) ----
  const handleForgot = async (email: string) => {
    const request = supabase.auth.resetPasswordForEmail(email);
    request.catch(() => {});

    // Supabase's built-in email sender can be very slow, so don't wait forever.
    const result = await Promise.race([
      request,
      new Promise<"timeout">((resolve) =>
        setTimeout(() => resolve("timeout"), 12000),
      ),
    ]);

    if (result === "timeout") {
      Alert.alert(
        "Sending is slow",
        "Your code may take a few minutes to arrive. Check your inbox and spam folder.",
      );
    } else if (result.error) {
      throw result.error;
    }
    setPendingEmail(email);
    setStep("reset");
  };

  const handleReset = async (code: string, password: string) => {
    const verified = await supabase.auth.verifyOtp({
      email: pendingEmail,
      token: code,
      type: "recovery",
    });
    if (verified.error) throw verified.error;

    const updated = await supabase.auth.updateUser({ password });
    if (updated.error) throw updated.error;

    Alert.alert("Password updated", "You're now logged in.");
    setGuestName("");
    setStep("home");
  };

  if (step === "loading") {
    return <LoadingScreen onFinish={finishLoading} />;
  }

  if (step === "welcome") {
    return (
      <WelcomeScreen
        onCreateAccount={() => setStep("signup")}
        onLogin={() => setStep("login")}
        onGuest={() => goGuest("welcome")}
      />
    );
  }

  if (step === "signup") {
    return (
      <SignUpScreen
        onSubmit={handleSignUp}
        onGuest={() => goGuest("signup")}
        onLogin={() => setStep("login")}
      />
    );
  }

  if (step === "login") {
    return (
      <LoginScreen
        onSubmit={handleLogin}
        onGuest={() => goGuest("login")}
        onForgotPassword={() => setStep("forgot")}
        onSignUp={() => setStep("signup")}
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
        onBack={() => setStep(guestFrom)}
      />
    );
  }

  if (step === "forgot") {
    return (
      <ForgotPasswordScreen
        onSubmit={handleForgot}
        onBack={() => setStep("login")}
      />
    );
  }

  if (step === "reset") {
    return (
      <ResetPasswordScreen
        email={pendingEmail}
        onSubmit={handleReset}
        onBack={() => setStep("login")}
      />
    );
  }

  return <MainApp guestName={guestName} onLogout={() => setStep("welcome")} />;
}
