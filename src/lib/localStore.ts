import AsyncStorage from "@react-native-async-storage/async-storage";

// Everything a guest writes stays on this phone, tagged with owner "guest".
// Signed-in users' entries are tagged with their account id instead.
export const GUEST_OWNER = "guest";

const KEYS = {
  guestName: "guestName",
  guestActive: "guestActive",
  entries: "entries",
  drafts: "drafts",
};

// ---- Types ----

export type Entry = {
  id: string;
  owner: string;
  createdAt: string;

  passage: string;
  scripture: string;
  translation?: string;

  observation: string;
  application: string;
  oneThing?: string;
  remindEvening?: boolean;
  prayer: string;
  tags?: string[];
};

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

// ---- Internal storage helpers ----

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

function draftKey(owner: string) {
  return `${KEYS.drafts}:${owner}`;
}

// ---- Guest profile ----

export async function getGuest() {
  const [name, active] = await Promise.all([
    AsyncStorage.getItem(KEYS.guestName),
    AsyncStorage.getItem(KEYS.guestActive),
  ]);

  return {
    name: name ?? "",
    active: active === "1",
  };
}

export async function saveGuest(name: string) {
  await AsyncStorage.setItem(KEYS.guestName, name);
  await AsyncStorage.setItem(KEYS.guestActive, "1");
}

export async function setGuestActive(active: boolean) {
  await AsyncStorage.setItem(KEYS.guestActive, active ? "1" : "0");
}

// ---- Entries ----

export async function listEntries(owner: string): Promise<Entry[]> {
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

// ---- Drafts ----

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

// ---- Guest account migration ----

export async function moveGuestEntriesTo(userId: string) {
  const all = await readEntries();

  await writeEntries(
    all.map((e) => (e.owner === GUEST_OWNER ? { ...e, owner: userId } : e)),
  );

  const guestDraft = await getDraft(GUEST_OWNER);

  if (guestDraft) {
    await saveDraft(userId, guestDraft);
    await clearDraft(GUEST_OWNER);
  }
}

// ---- Delete guest data ----

export async function deleteGuestData() {
  const all = await readEntries();

  await writeEntries(all.filter((e) => e.owner !== GUEST_OWNER));

  await AsyncStorage.multiRemove([
    KEYS.guestName,
    KEYS.guestActive,
    draftKey(GUEST_OWNER),
  ]);
}
