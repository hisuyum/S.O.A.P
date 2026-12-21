import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";

WebBrowser.maybeCompleteAuthSession();

// Opens Google's sign-in page in a browser window, then logs the user in.
// Returns true when signed in, false if the user closed the window.
export async function signInWithGoogle(): Promise<boolean> {
  // Expo Go can only receive exp:// links, never your own scheme (soap://),
  // so build that address by hand when running inside Expo Go.
  // Add the printed address to Supabase > Authentication > URL Configuration.
  const inExpoGo =
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  const hostUri = Constants.expoConfig?.hostUri; // e.g. 192.168.1.5:8081
  const redirectTo =
    inExpoGo && hostUri
      ? `exp://${hostUri}/--/google-auth`
      : Linking.createURL("google-auth");
  console.log("Google redirect URL:", redirectTo);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    throw error ?? new Error("Couldn't start Google sign-in.");
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== "success") return false; // window closed or cancelled

  // Supabase sends the login tokens back after a "#" in the URL.
  const params = new URLSearchParams(result.url.split("#")[1] ?? "");
  const failure = params.get("error_description");
  if (failure) throw new Error(failure.replace(/\+/g, " "));

  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");
  if (!access_token || !refresh_token) {
    throw new Error("Google sign-in didn't finish. Please try again.");
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (sessionError) throw sessionError;
  return true;
}
