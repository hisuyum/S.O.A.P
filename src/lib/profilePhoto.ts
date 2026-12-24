import AsyncStorage from "@react-native-async-storage/async-storage";
import { File, Paths } from "expo-file-system";

// One custom photo per owner: "guest" or an account id.
const key = (owner: string) => `profilePhoto:${owner}`;

// Returns the saved photo's address, or null if there isn't one.
export async function getPhoto(owner: string): Promise<string | null> {
  try {
    const uri = await AsyncStorage.getItem(key(owner));
    if (!uri) return null;
    return new File(uri).exists ? uri : null;
  } catch {
    return null;
  }
}

// Opens the gallery with a square crop. Returns the new photo's address,
// or null if the user cancelled. Throws if the photo picker isn't in this build.
export async function choosePhoto(owner: string): Promise<string | null> {
  const ImagePicker = await import("expo-image-picker");
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });
  if (result.canceled) return null;

  // The picker's own copy is temporary, so keep one inside the app.
  const source = new File(result.assets[0].uri);
  const target = new File(Paths.document, `profile-${owner}-${Date.now()}.jpg`);
  source.copy(target);

  const old = await AsyncStorage.getItem(key(owner));
  await AsyncStorage.setItem(key(owner), target.uri);
  if (old) {
    try {
      new File(old).delete();
    } catch {
      // old file already gone
    }
  }
  return target.uri;
}

export async function removePhoto(owner: string) {
  const old = await AsyncStorage.getItem(key(owner));
  await AsyncStorage.removeItem(key(owner));
  if (old) {
    try {
      new File(old).delete();
    } catch {
      // already gone
    }
  }
}
