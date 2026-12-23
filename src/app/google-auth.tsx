import { Redirect } from "expo-router";

// The sign-in link soap://google-auth lands here. Without this file,
// Expo Router shows "unmatched route". Just send the user back to the app.
export default function GoogleAuthRedirect() {
  return <Redirect href="/" />;
}
