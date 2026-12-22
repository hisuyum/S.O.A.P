import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { supabase } from "./supabase";

WebBrowser.maybeCompleteAuthSession();

// Reads the login tokens Supabase puts after the "#" and starts the session.
async function finishWithUrl(url: string) {
  const params = new URLSearchParams(url.split("#")[1] ?? "");
  const failure = params.get("error_description");
  if (failure) throw new Error(failure.replace(/\+/g, " "));

  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");
  if (!access_token || !refresh_token) {
    throw new Error("Google sign-in didn't finish. Please try again.");
  }

  const { error } = await supabase.auth.setSession({
    access_token,
    refresh_token,
  });
  if (error) throw error;
}

// Opens Google's sign-in page in a browser window, then logs the user in.
// Returns true when signed in, false if the user closed the window.
export async function signInWithGoogle(): Promise<boolean> {
  const redirectTo = Linking.createURL("google-auth"); // soap://google-auth
  console.log("Google redirect URL:", redirectTo);
  console.log("Opening Google sign-in...");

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

  // Android sometimes never reports back from the browser window, so also
  // listen for the soap:// link arriving in the app. Whichever comes first wins.
  let subscription: { remove: () => void } | undefined;
  const fromLink = new Promise<string>((resolve) => {
    subscription = Linking.addEventListener("url", ({ url }) => {
      console.log("Link received:", url.slice(0, 60));
      if (url.startsWith(redirectTo)) resolve(url);
    });
  });
  const fromBrowser = WebBrowser.openAuthSessionAsync(
    data.url,
    redirectTo,
  ).then((result) => {
    console.log("Browser window result:", result.type);
    return result.type === "success" ? result.url : null;
  });

  try {
    const finalUrl = await Promise.race([fromLink, fromBrowser]);
    if (!finalUrl) return false; // window closed or cancelled
    await finishWithUrl(finalUrl);
    return true;
  } finally {
    subscription?.remove();
  }
}
