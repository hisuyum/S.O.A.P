import { Redirect } from "expo-router";

// Any link the router doesn't recognize (for example the sign-in return
// link) just goes back to the start of the app.
export default function NotFound() {
  return <Redirect href="/" />;
}