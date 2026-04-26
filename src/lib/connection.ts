import { Preferences } from "@capacitor/preferences";
import { RouterOSClient } from "./routeros/client";

export interface SavedProfile {
  id: string;
  name: string;
  host: string;
  port: number;
  username: string;
  /** Password is only persisted if the user opted in. */
  password?: string;
  rememberPassword: boolean;
  lastUsed?: number;
}

const PROFILES_KEY = "mikrobox.profiles";
const LAST_PROFILE_KEY = "mikrobox.lastProfile";

export async function loadProfiles(): Promise<SavedProfile[]> {
  const { value } = await Preferences.get({ key: PROFILES_KEY });
  if (!value) return [];
  try {
    return JSON.parse(value) as SavedProfile[];
  } catch {
    return [];
  }
}

export async function saveProfiles(profiles: SavedProfile[]): Promise<void> {
  await Preferences.set({
    key: PROFILES_KEY,
    value: JSON.stringify(profiles),
  });
}

export async function upsertProfile(profile: SavedProfile): Promise<SavedProfile[]> {
  const all = await loadProfiles();
  const idx = all.findIndex((p) => p.id === profile.id);
  if (idx >= 0) all[idx] = profile;
  else all.push(profile);
  await saveProfiles(all);
  return all;
}

export async function removeProfile(id: string): Promise<SavedProfile[]> {
  const all = (await loadProfiles()).filter((p) => p.id !== id);
  await saveProfiles(all);
  return all;
}

export async function setLastProfile(id: string | null): Promise<void> {
  if (id) {
    await Preferences.set({ key: LAST_PROFILE_KEY, value: id });
  } else {
    await Preferences.remove({ key: LAST_PROFILE_KEY });
  }
}

export async function getLastProfileId(): Promise<string | null> {
  const { value } = await Preferences.get({ key: LAST_PROFILE_KEY });
  return value ?? null;
}

/**
 * Singleton client used by the app. We keep a single connection and reuse it
 * across screens.
 */
let activeClient: RouterOSClient | null = null;

export function getActiveClient(): RouterOSClient | null {
  return activeClient;
}

export function setActiveClient(client: RouterOSClient | null): void {
  activeClient = client;
}
