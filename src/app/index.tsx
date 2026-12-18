import { useState } from "react";
import HomeScreen from "../components/HomeScreen";
import LoadingScreen from "../components/LoadingScreen";
import LoginScreen from "../components/LoginScreen";
import SignUpScreen from "../components/SignupScreen";
import WelcomeScreen from "../components/WelcomeScreen";

type Step = "loading" | "welcome" | "signup" | "login" | "home";

export default function Index() {
  const [step, setStep] = useState<Step>("loading");

  if (step === "loading") {
    return <LoadingScreen onFinish={() => setStep("welcome")} />;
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
        onSubmit={(data) => {
          console.log(data); // connect your backend here
          setStep("home");
        }}
        onGuest={() => setStep("home")}
        onLogin={() => setStep("login")}
      />
    );
  }

  if (step === "login") {
    return (
      <LoginScreen
        onSubmit={(data) => {
          console.log(data); // connect your backend here
          setStep("home");
        }}
        onGuest={() => setStep("home")}
        onForgotPassword={() => {}} // reset screen goes here later
        onSignUp={() => setStep("signup")}
      />
    );
  }

  return <HomeScreen />;
}
