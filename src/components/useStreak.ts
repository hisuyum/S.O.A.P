import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { AppState } from "react-native";

const MAX_DAYS = 120; // how many opened days to remember

const pad = (n: number) => String(n).padStart(2, "0");
const keyOf = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

function compute(days: Set<string>) {
  // Count back from today while every day was opened.
  let streak = 0;
  while (days.has(keyOf(daysAgo(streak)))) streak++;

  // Monday to Sunday of this week: true where the app was opened.
  const sinceMonday = (new Date().getDay() + 6) % 7;
  const week = Array.from({ length: 7 }, (_, i) =>
    days.has(keyOf(daysAgo(sinceMonday - i))),
  );
  return { streak, week, loaded: true };
}

// Opening the app on a day counts that day. Miss a whole day and the streak
// starts again from 1 the next time the app is opened.
// Pass null until you know who is using the app (guest or account).
export function useStreak(owner: string | null) {
  const [state, setState] = useState({
    streak: 0,
    week: Array<boolean>(7).fill(false),
    loaded: false,
  });

  useEffect(() => {
    if (!owner) return;
    const storageKey = `openedDays:${owner}`;
    let cancelled = false;

    const record = async () => {
      let days: string[] = [];
      try {
        const raw = await AsyncStorage.getItem(storageKey);
        days = raw ? (JSON.parse(raw) as string[]) : [];
      } catch {
        // start fresh if the saved list can't be read
      }
      const today = keyOf(new Date());
      if (!days.includes(today)) {
        days = [...days, today].sort().slice(-MAX_DAYS);
        try {
          await AsyncStorage.setItem(storageKey, JSON.stringify(days));
        } catch {
          // not critical
        }
      }
      if (!cancelled) setState(compute(new Set(days)));
    };

    record();
    // Also counts a new day if the app stays open past midnight.
    const timer = setInterval(record, 60 * 1000);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") record();
    });
    return () => {
      cancelled = true;
      clearInterval(timer);
      sub.remove();
    };
  }, [owner]);

  return state;
}
