// lib/game.ts
// Pure game logic (no React, no UI) so it stays easy to test and reuse.

export const MAX_PLAYERS = 20;
export const MAX_NAME_LENGTH = 16;

export type Role = "civilian" | "undercover" | "misterWhite";

export type WordPair = {
  civilian: string;
  undercover: string;
  clue?: string;
};

export type Theme = {
  id: string;
  label: string;
  pairs: WordPair[];
};

export type GamePlayer = {
  id: string;
  name: string;
  role: Role;
  /** The word this player sees. Mister White has none. */
  word: string | null;
  alive: boolean;
};

export type Game = {
  players: GamePlayer[];
  pair: WordPair;
  /** The player who speaks first. Never Mister White. */
  starterId: string;
};

export type GameConfig = {
  names: string[];
  undercover: number;
  misterWhite: number;
  themeIds: string[];
  themes: Theme[];
  /** Pair used in the previous game: it is skipped so a replay never repeats it. */
  previousPair?: WordPair;
  rng?: () => number;
};

const samePair = (a: WordPair, b: WordPair) =>
  (a.civilian === b.civilian && a.undercover === b.undercover) ||
  (a.civilian === b.undercover && a.undercover === b.civilian);

/** Fisher-Yates shuffle. Returns a new array. */
export function shuffle<T>(items: readonly T[], rng: () => number = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Same rules the setup screen enforces. Returns an error message or null. */
export function validateConfig(
  playerCount: number,
  undercover: number,
  misterWhite: number,
): string | null {
  if (playerCount < 3) return "A game needs at least 3 players.";
  if (undercover < 1) return "A game needs at least 1 Undercover.";
  if (undercover + misterWhite > playerCount - 2)
    return "A game needs at least 2 civilians.";
  return null;
}

export function createGame({
  names,
  undercover,
  misterWhite,
  themeIds,
  themes,
  previousPair,
  rng = Math.random,
}: GameConfig): Game {
  const error = validateConfig(names.length, undercover, misterWhite);
  if (error) throw new Error(error);

  const allPairs = themes
    .filter((t) => themeIds.includes(t.id))
    .flatMap((t) => t.pairs);
  if (allPairs.length === 0)
    throw new Error("No word pairs for the chosen themes.");
  const fresh = previousPair
    ? allPairs.filter((p) => !samePair(p, previousPair))
    : allPairs;
  const pool = fresh.length > 0 ? fresh : allPairs;

  // Pick a pair, then flip a coin on which side the civilians get,
  // so the same pair does not always favour the same word.
  const picked = pool[Math.floor(rng() * pool.length)];
  const pair: WordPair =
    rng() < 0.5
      ? picked
      : { ...picked, civilian: picked.undercover, undercover: picked.civilian };

  const roles: Role[] = shuffle(
    [
      ...Array<Role>(undercover).fill("undercover"),
      ...Array<Role>(misterWhite).fill("misterWhite"),
      ...Array<Role>(names.length - undercover - misterWhite).fill("civilian"),
    ],
    rng,
  );

  const players: GamePlayer[] = names.map((name, i) => ({
    id: `p${i}`,
    name,
    role: roles[i],
    word:
      roles[i] === "civilian"
        ? pair.civilian
        : roles[i] === "undercover"
          ? pair.undercover
          : null,
    alive: true,
  }));

  const eligible = players.filter((p) => p.role !== "misterWhite");
  const starter = eligible[Math.floor(rng() * eligible.length)];

  return { players, pair, starterId: starter.id };
}

/** Table order starting from the player who speaks first. */
export function speakingOrder(game: Game): GamePlayer[] {
  const start = game.players.findIndex((p) => p.id === game.starterId);
  return [...game.players.slice(start), ...game.players.slice(0, start)].filter(
    (p) => p.alive,
  );
}

// ---------------------------------------------------------------------------
// Voting, elimination and win conditions
// ---------------------------------------------------------------------------

export type Winner = "civilians" | "infiltrators" | "misterWhite";

/**
 * Civilians win when no Undercover and no Mister White are left.
 * Infiltrators win when civilians <= undercover + Mister White.
 * Returns null while the game goes on.
 */
export function checkWinner(game: Game): Exclude<Winner, "misterWhite"> | null {
  const alive = game.players.filter((p) => p.alive);
  const civilians = alive.filter((p) => p.role === "civilian").length;
  const infiltrators = alive.length - civilians;
  if (infiltrators === 0) return "civilians";
  if (civilians <= infiltrators) return "infiltrators";
  return null;
}

/** votes maps voterId -> targetId. Returns the vote count and the top players (more than one means a tie). */
export function tallyVotes(votes: Record<string, string>) {
  const tally: Record<string, number> = {};
  for (const target of Object.values(votes)) {
    tally[target] = (tally[target] ?? 0) + 1;
  }
  const max = Math.max(0, ...Object.values(tally));
  const leaders = Object.keys(tally).filter((id) => tally[id] === max);
  return { tally, leaders };
}

/** Returns a new game where the given player is out. */
export function eliminate(game: Game, playerId: string): Game {
  return {
    ...game,
    players: game.players.map((p) =>
      p.id === playerId ? { ...p, alive: false } : p,
    ),
  };
}

const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

/** Mister White's guess: ignores case, accents, spaces and punctuation. */
export function isGuessCorrect(game: Game, guess: string): boolean {
  const g = normalize(guess);
  return g.length > 0 && g === normalize(game.pair.civilian);
}
