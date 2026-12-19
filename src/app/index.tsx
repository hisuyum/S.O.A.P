import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "react-native";
import ForgotPasswordScreen from "../components/ForgotPasswordScreen";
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
  | "forgot"
  | "reset"
  | "home";

export default function Index() {
  const [step, setStep] = useState<Step>("loading");
  const [pendingEmail, setPendingEmail] = useState("");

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
    setStep("home");
  };

  // ---- Forgot / reset password (still uses an emailed code) ----
  const handleForgot = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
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
        onGuest={() => setStep("home")}
      />
    );
  }

  if (step === "signup") {
    return (
      <SignUpScreen
        onSubmit={handleSignUp}
        onGuest={() => setStep("home")}
        onLogin={() => setStep("login")}
      />
    );
  }

  if (step === "login") {
    return (
      <LoginScreen
        onSubmit={handleLogin}
        onGuest={() => setStep("home")}
        onForgotPassword={() => setStep("forgot")}
        onSignUp={() => setStep("signup")}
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

  return <MainApp onLogout={() => setStep("welcome")} />;
}
