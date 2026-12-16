// lib/storage.ts
// Remembers the lobby (players, roles, themes) between launches.
import AsyncStorage from "@react-native-async-storage/async-storage";
import { MAX_NAME_LENGTH, MAX_PLAYERS } from "./game";

const LOBBY_KEY = "haricovera:lobby:v1";

export type SavedLobby = {
  names: string[];
  undercover: number;
  misterWhite: number;
  themeIds: string[];
};

const toCount = (value: unknown) =>
  typeof value === "number" && Number.isInteger(value) && value >= 0
    ? value
    : 0;

/** Turns raw stored text into a safe lobby. Returns null if it is missing or corrupt. */
export function parseLobby(
  raw: string | null,
  validThemeIds: string[],
): SavedLobby | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;

    const names: string[] = Array.isArray(data.names)
      ? data.names
          .filter((n: unknown): n is string => typeof n === "string")
          .map((n: string) => n.slice(0, MAX_NAME_LENGTH))
          .slice(0, MAX_PLAYERS)
      : [];
    const themeIds: string[] = Array.isArray(data.themeIds)
      ? data.themeIds.filter(
          (id: unknown): id is string =>
            typeof id === "string" && validThemeIds.includes(id),
        )
      : validThemeIds;

    // Same limit as the lobby: at least 2 civilians must remain.
    const maxSpecial = Math.max(0, names.length - 2);
    const undercover = Math.min(toCount(data.undercover), maxSpecial);
    const misterWhite = Math.min(
      toCount(data.misterWhite),
      maxSpecial - undercover,
    );

    return { names, undercover, misterWhite, themeIds };
  } catch {
    return null;
  }
}

export async function loadLobby(
  validThemeIds: string[],
): Promise<SavedLobby | null> {
  try {
    return parseLobby(await AsyncStorage.getItem(LOBBY_KEY), validThemeIds);
  } catch {
    return null; // Storage is a convenience: never block the game on it.
  }
}

export async function saveLobby(lobby: SavedLobby): Promise<void> {
  try {
    await AsyncStorage.setItem(LOBBY_KEY, JSON.stringify(lobby));
  } catch {}
}

export async function clearLobby(): Promise<void> {
  try {
    await AsyncStorage.removeItem(LOBBY_KEY);
  } catch {}
}
