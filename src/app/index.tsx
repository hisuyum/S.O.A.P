import { useState } from "react";
import HomeScreen from "../components/HomeScreen";
import LoadingScreen from "../components/LoadingScreen";

export default function Index() {
  const [loading, setLoading] = useState(true);

  if (loading) {
    return <LoadingScreen onFinish={() => setLoading(false)} />;
  }
  return <HomeScreen/>;
}