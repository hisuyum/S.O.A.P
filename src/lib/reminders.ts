import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

const KEY = "reminderTime"; // e.g. "6:30 AM"; only saved once it is scheduled
const ID = "daily-soap-reminder";
const CHANNEL = "daily-reminder";

export const REMINDER_TIMES = [
  "5:30 AM",
  "6:00 AM",
  "6:30 AM",
  "7:00 AM",
  "8:00 AM",
  "9:00 PM",
];

// Show the reminder even if the app is open when it goes off.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// "6:30 AM" -> { hour: 6, minute: 30 }, "9:00 PM" -> { hour: 21, minute: 0 }
function parseTime(label: string) {
  const m = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!m) return null;
  let hour = Number(m[1]) % 12;
  if (m[3].toUpperCase() === "PM") hour += 12;
  return { hour, minute: Number(m[2]) };
}

export async function getReminderTime(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// Schedules a reminder that repeats every day at this time.
// Returns false if the person has not allowed notifications.
export async function enableDailyReminder(label: string): Promise<boolean> {
  const time = parseTime(label);
  if (!time) return false;

  // Android 13 and newer needs the channel to exist before asking permission.
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Daily reminder",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== "granted") return false;

  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: {
      title: "Time for your S.O.A.P.",
      body: "Take a few quiet minutes in God's Word today.",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: time.hour,
      minute: time.minute,
      channelId: CHANNEL,
    },
  });
  await AsyncStorage.setItem(KEY, label);
  return true;
}

export async function disableDailyReminder() {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  await AsyncStorage.removeItem(KEY);
}
