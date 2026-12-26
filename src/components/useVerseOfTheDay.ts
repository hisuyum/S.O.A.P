import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { stripMarkers } from "./VerseText";
import { verses } from "./verses";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

// Same verse all day, a different one tomorrow. Looks random, but it only
// repeats after every verse in the list has been shown once.
function pickVerse(year: number, month: number, day: number) {
  const days = Math.floor(Date.UTC(year, month, day) / 86400000);
  const n = verses.length;
  let stride = 7;
  while (gcd(stride, n) !== 1) stride += 2;
  return verses[(days * stride) % n];
}

// Follows the phone's date: updates at midnight and when the app reopens.
export function useVerseOfTheDay() {
  const [key, setKey] = useState(todayKey);

  useEffect(() => {
    const update = () => setKey(todayKey());
    const timer = setInterval(update, 60 * 1000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") update();
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const [year, month, day] = key.split("-").map(Number);
  const raw = pickVerse(year, month, day);
  return {
    dateLabel: `${MONTHS[month]} ${day}`,
    verse: { ref: raw.ref, text: stripMarkers(raw.text), marked: raw.text },
    version: "KJV",
  };
}
