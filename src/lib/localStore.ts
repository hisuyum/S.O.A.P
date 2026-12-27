import AsyncStorage from "@react-native-async-storage/async-storage";

// Everything a guest writes stays on this phone, tagged with owner "guest".
// Signed-in users' entries are tagged with their account id instead.
export const GUEST_OWNER = "guest";

const KEYS = {
  guestName: "guestName",
  guestActive: "guestActive",
  entries: "entries",
};

export type Entry = {
  id: string;
  owner: string; // "guest" or an account id
  createdAt: string;
  passage: string;
  scripture: string;
  observation: string;
  application: string;
  prayer: string;
  oneThing?: string;
  tags?: string[];
  translation?: string;
  remindEvening?: boolean;
  favorite?: boolean;
};

// An unfinished devotion. step is 0 to 3 (Scripture to Prayer).
export type Draft = {
  step: number;
  passage: string;
  translation: string;
  verseText: string;
  observation: string;
  application: string;
  oneThing: string;
  remindEvening: boolean;
  prayer: string;
  tags: string[];
  updatedAt: string;
};

const draftKey = (owner: string) => `draft:${owner}`;
const savedKey = (owner: string) => `savedVerses:${owner}`;

async function readEntries(): Promise<Entry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.entries);
    return raw ? (JSON.parse(raw) as Entry[]) : [];
  } catch {
    return [];
  }
}

async function writeEntries(entries: Entry[]) {
  await AsyncStorage.setItem(KEYS.entries, JSON.stringify(entries));
}

// ---- Guest profile ----

export async function getGuest() {
  const [name, active] = await Promise.all([
    AsyncStorage.getItem(KEYS.guestName),
    AsyncStorage.getItem(KEYS.guestActive),
  ]);
  return { name: name ?? "", active: active === "1" };
}

export async function saveGuest(name: string) {
  await AsyncStorage.setItem(KEYS.guestName, name);
  await AsyncStorage.setItem(KEYS.guestActive, "1");
}

// "Active" only means: reopen the app as this guest. It never deletes data.
export async function setGuestActive(active: boolean) {
  await AsyncStorage.setItem(KEYS.guestActive, active ? "1" : "0");
}

// ---- Entries (used once the Journal and New screens exist) ----

export async function listEntries(owner: string) {
  const all = await readEntries();
  return all
    .filter((e) => e.owner === owner)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addEntry(
  owner: string,
  data: Omit<Entry, "id" | "owner" | "createdAt">,
) {
  const entry: Entry = {
    ...data,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    owner,
    createdAt: new Date().toISOString(),
  };
  const all = await readEntries();
  await writeEntries([...all, entry]);
  return entry;
}

export async function countGuestEntries() {
  return (await listEntries(GUEST_OWNER)).length;
}

// Re-tags guest entries as belonging to the account.
export async function moveGuestEntriesTo(userId: string) {
  const all = await readEntries();
  await writeEntries(
    all.map((e) => (e.owner === GUEST_OWNER ? { ...e, owner: userId } : e)),
  );
}

// Removes the guest name and every guest entry. Account entries are untouched.
export async function deleteGuestData() {
  const all = await readEntries();
  await writeEntries(all.filter((e) => e.owner !== GUEST_OWNER));
  await AsyncStorage.multiRemove([
    KEYS.guestName,
    KEYS.guestActive,
    draftKey(GUEST_OWNER),
    savedKey(GUEST_OWNER),
  ]);
}

// ---- Drafts (one per owner) ----

export async function getDraft(owner: string): Promise<Draft | null> {
  try {
    const raw = await AsyncStorage.getItem(draftKey(owner));
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export async function saveDraft(owner: string, draft: Draft) {
  await AsyncStorage.setItem(draftKey(owner), JSON.stringify(draft));
}

export async function clearDraft(owner: string) {
  await AsyncStorage.removeItem(draftKey(owner));
}

// ---- Changing saved entries ----

export async function updateEntry(id: string, patch: Partial<Entry>) {
  const all = await readEntries();
  await writeEntries(all.map((e) => (e.id === id ? { ...e, ...patch } : e)));
}

export async function deleteEntry(id: string) {
  const all = await readEntries();
  await writeEntries(all.filter((e) => e.id !== id));
}

// ---- Saved verses (the Save button on the verse of the day) ----

export type SavedVerse = {
  id: string; // translation + reference, so the same verse is saved once
  ref: string;
  text: string;
  translation: string;
  savedAt: string;
};

export const verseId = (ref: string, translation: string) =>
  `${translation}:${ref.replace(/[–—]/g, "-").toLowerCase()}`;

export async function listSavedVerses(owner: string): Promise<SavedVerse[]> {
  try {
    const raw = await AsyncStorage.getItem(savedKey(owner));
    const list = raw ? (JSON.parse(raw) as SavedVerse[]) : [];
    return list.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
  } catch {
    return [];
  }
}

export async function saveVerse(
  owner: string,
  verse: { ref: string; text: string; translation: string },
) {
  const list = await listSavedVerses(owner);
  const id = verseId(verse.ref, verse.translation);
  if (list.some((v) => v.id === id)) return;
  const next: SavedVerse = { ...verse, id, savedAt: new Date().toISOString() };
  await AsyncStorage.setItem(savedKey(owner), JSON.stringify([next, ...list]));
}

export async function removeSavedVerse(owner: string, id: string) {
  const list = await listSavedVerses(owner);
  await AsyncStorage.setItem(
    savedKey(owner),
    JSON.stringify(list.filter((v) => v.id !== id)),
  );
}
