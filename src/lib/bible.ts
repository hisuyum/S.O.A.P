import { stripMarkers } from "../components/VerseText";
import { verses } from "../components/verses";

// Free, public-domain translations only. The NIV needs a license.
export const TRANSLATIONS = [
  { id: "kjv", label: "KJV", name: "King James Version" },
  { id: "web", label: "WEB", name: "World English Bible" },
] as const;

export type TranslationId = (typeof TRANSLATIONS)[number]["id"];

const clean = (s: string) =>
  s.toLowerCase().replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();

// "Philippians 4:6-7" -> "Philippians 4:6–7"
export const prettyRef = (ref: string) =>
  ref
    .replace(/[–—]/g, "-")
    .replace(/(\d)-(\d)/g, "$1–$2")
    .replace(/\s+/g, " ")
    .trim();

const NOT_FOUND = "Couldn't find that passage. Try a format like John 3:16-18.";

// Looks the passage up on this phone first (King James verse list), then on
// bible-api.com. Throws an Error whose message is safe to show to the user.
export async function loadPassage(
  reference: string,
  translation: TranslationId,
) {
  const wanted = clean(reference);

  if (translation === "kjv") {
    const local = verses.find((v) => clean(v.ref) === wanted);
    if (local)
      return {
        reference: prettyRef(local.ref),
        text: stripMarkers(local.text),
      };
  }

  let res: Response;
  try {
    res = await fetch(
      `https://bible-api.com/${encodeURI(wanted)}?translation=${translation}`,
    );
  } catch {
    throw new Error("Couldn't load the verse. Check your internet connection.");
  }
  if (!res.ok) throw new Error(NOT_FOUND);

  const data = await res.json();
  const text = String(data.text ?? "")
    .replace(/\s*\n\s*/g, " ")
    .trim();
  if (!text) throw new Error(NOT_FOUND);

  return { reference: prettyRef(String(data.reference ?? reference)), text };
}
