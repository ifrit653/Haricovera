import Card from "@/components/Card";
import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import wordsData from "@/constants/words.json";
import { useThemeColors } from "@/hooks/useThemeColors";
import {
  Game,
  Role,
  Winner,
  checkWinner,
  createGame,
  eliminate,
  isGuessCorrect,
  shuffle,
  speakingOrder,
  tallyVotes,
} from "@/lib/game";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, TextInput, View } from "react-native";

type RawParam = string | string[] | undefined;
type Phase =
  | "reveal"
  | "discussion"
  | "voting"
  | "eliminated"
  | "mrWhiteGuess"
  | "gameOver";

const ROLE_LABEL: Record<Role, string> = {
  civilian: "a Civilian",
  undercover: "an Undercover",
  misterWhite: "Mister White",
};

const first = (value: RawParam) => (Array.isArray(value) ? value[0] : value);

function parseStringList(value: RawParam): string[] | null {
  try {
    const parsed = JSON.parse(first(value) ?? "");
    return Array.isArray(parsed) && parsed.every((v) => typeof v === "string")
      ? parsed
      : null;
  } catch {
    return null;
  }
}

type BuildResult = { game: Game | null; error: string | null };

function buildGame(
  params: Record<string, RawParam>,
  previousPair?: Game["pair"],
): BuildResult {
  const names = parseStringList(params.players);
  const themeIds = parseStringList(params.themes);
  if (!names || !themeIds)
    return {
      game: null,
      error: "Could not read the players or themes sent by the lobby.",
    };
  try {
    const game = createGame({
      names,
      themeIds,
      themes: wordsData.themes,
      previousPair,
      undercover: Number(first(params.undercover)) || 0,
      misterWhite: Number(first(params.misterWhite)) || 0,
    });
    return { game, error: null };
  } catch (e) {
    // Never hide the reason: a silent failure is impossible to debug.
    console.warn("Could not create the game:", e);
    return { game: null, error: e instanceof Error ? e.message : String(e) };
  }
}

export default function GameScreen() {
  const router = useRouter();
  const theme = useThemeColors();
  const params = useLocalSearchParams();
  const navigation = useNavigation();

  // Built once, as soon as the lobby's params are available: re-rendering
  // must never re-deal the roles.
  const [game, setGame] = useState<Game | null>(null);
  const [buildError, setBuildError] = useState<string | null>(null);
  const hasBuilt = useRef(false);
  useEffect(() => {
    if (hasBuilt.current) return;
    if (first(params.players) === undefined) {
      setBuildError("No game settings were sent by the lobby.");
      return;
    }
    hasBuilt.current = true;
    const result = buildGame(params);
    setGame(result.game);
    setBuildError(result.error);
  }, [params]);
  const [phase, setPhase] = useState<Phase>("reveal");

  // Reveal
  const [index, setIndex] = useState(0);
  const [wordVisible, setWordVisible] = useState(false);

  // Voting
  const [round, setRound] = useState(1);
  const [voterIndex, setVoterIndex] = useState(0);
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [tiedIds, setTiedIds] = useState<string[] | null>(null); // set during the revote
  const [pickedAtRandom, setPickedAtRandom] = useState(false);

  // Elimination and end
  const [eliminatedId, setEliminatedId] = useState<string | null>(null);
  const [guess, setGuess] = useState("");
  const [guessWrong, setGuessWrong] = useState(false);
  const [winner, setWinner] = useState<Winner | null>(null);

  // Leaving mid-game (back button or swipe) asks first. Once the game is over, leaving is free.
  usePreventRemove(game !== null && phase !== "gameOver", ({ data }) => {
    Alert.alert("Leave the game?", "The current game will be lost.", [
      { text: "Stay", style: "cancel" },
      {
        text: "Leave",
        style: "destructive",
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });

  const backToLobby = () =>
    router.canGoBack() ? router.back() : router.replace("/setupScreen");

  if (!game) {
    // The game is created right after the first render: show nothing until then.
    if (!buildError) return null;
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ThemedText variant="heading">Game not found</ThemedText>
          <ThemedText style={styles.gap}>
            The game could not be created. Go back to the lobby and start again.
          </ThemedText>
          {buildError && (
            <ThemedText variant="caption" style={styles.centerText}>
              Details: {buildError}
            </ThemedText>
          )}
          <ThemedButton onPress={backToLobby}>Back to lobby</ThemedButton>
        </View>
      </ScreenWrapper>
    );
  }

  // ----- Flow helpers -------------------------------------------------------

  const resetRoundState = () => {
    setVotes({});
    setVoterIndex(0);
    setSelected(null);
    setTiedIds(null);
    setPickedAtRandom(false);
    setEliminatedId(null);
    setGuess("");
    setGuessWrong(false);
  };

  const startNextRound = () => {
    setRound((r) => r + 1);
    resetRoundState();
    setPhase("discussion");
  };

  // Same players and settings, new roles and a new word pair.
  const replay = () => {
    const { game: fresh } = buildGame(params, game.pair);
    if (!fresh) return;
    setGame(fresh);
    resetRoundState();
    setRound(1);
    setIndex(0);
    setWordVisible(false);
    setWinner(null);
    setPhase("reveal");
  };

  const afterElimination = (g: Game) => {
    const result = checkWinner(g);
    if (result) {
      setWinner(result);
      setPhase("gameOver");
    } else {
      startNextRound();
    }
  };

  const resolveElimination = (id: string, random = false) => {
    setPickedAtRandom(random);
    setGame(eliminate(game, id));
    setEliminatedId(id);
    setPhase("eliminated");
  };

  const alive = game.players.filter((p) => p.alive);

  // ----- Reveal -------------------------------------------------------------

  if (phase === "reveal") {
    const player = game.players[index];
    const isLast = index === game.players.length - 1;
    const next = () => {
      setWordVisible(false);
      if (isLast) setPhase("discussion");
      else setIndex(index + 1);
    };

    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ThemedText variant="caption" color="secondary">
            Player {index + 1} of {game.players.length}
          </ThemedText>

          {!wordVisible ? (
            <>
              <ThemedText variant="heading" style={[styles.gap, styles.centerText]}>
                Pass the phone to {player.name}
              </ThemedText>
              <ThemedText style={[styles.gap, styles.centerText]}>
                Make sure nobody else is looking.
              </ThemedText>
              <ThemedButton onPress={() => setWordVisible(true)}>
                Show my word
              </ThemedButton>
            </>
          ) : (
            <>
              <ThemedText variant="heading" style={[styles.gap, styles.centerText]}>
                {player.name}
              </ThemedText>
              <Card style={styles.wordCard}>
                <ThemedText variant="title" color="greyWhite" style={styles.centerText}>
                  {player.word ?? "Mister White"}
                </ThemedText>
              </Card>
              <ThemedText style={[styles.gap, styles.centerText]}>
                {player.word
                  ? "Remember it, then hide it before passing the phone."
                  : "You have no word. Listen to the clues and blend in."}
              </ThemedText>
              <ThemedButton onPress={next}>
                {isLast ? "Start the game" : "Hide and pass on"}
              </ThemedButton>
            </>
          )}
        </View>
      </ScreenWrapper>
    );
  }

  // ----- Discussion (one per round) ----------------------------------------

  if (phase === "discussion") {
    const order = speakingOrder(game);
    return (
      <ScreenWrapper>
        <ScrollView contentContainerStyle={styles.scroll}>
          <ThemedText variant="caption" color="secondary" style={styles.centerText}>
            Round {round}
          </ThemedText>
          <ThemedText variant="heading" style={styles.centerText}>
            Give your clues
          </ThemedText>
          <ThemedText style={[styles.gap, styles.centerText]}>
            {order[0].name} speaks first. Each player gives one clue about their
            word, without saying it. Go around the table in this order:
          </ThemedText>
          {order.map((p, i) => (
            <Card key={p.id} style={styles.orderRow} horizontalAlign="flex-start">
              <ThemedText color="greyWhite">
                {i + 1}. {p.name}
              </ThemedText>
            </Card>
          ))}
          <ThemedButton style={styles.gap} onPress={() => setPhase("voting")}>
            Go to the vote
          </ThemedButton>
        </ScrollView>
      </ScreenWrapper>
    );
  }

  // ----- Voting (one player at a time) -------------------------------------

  if (phase === "voting") {
    const voter = alive[voterIndex];
    // Nobody votes for themselves. During a revote, only the tied players can be picked.
    const targets = alive.filter(
      (p) => p.id !== voter.id && (!tiedIds || tiedIds.includes(p.id)),
    );
    const isLastVoter = voterIndex === alive.length - 1;

    const confirmVote = () => {
      if (!selected) return;
      const newVotes = { ...votes, [voter.id]: selected };
      setSelected(null);

      if (!isLastVoter) {
        setVotes(newVotes);
        setVoterIndex(voterIndex + 1);
        return;
      }

      const { leaders } = tallyVotes(newVotes);
      if (leaders.length === 1) {
        resolveElimination(leaders[0]);
      } else if (!tiedIds) {
        // First tie: vote again, only between the tied players.
        setTiedIds(leaders);
        setVotes({});
        setVoterIndex(0);
      } else {
        // Second tie: pick one of the tied players at random.
        resolveElimination(shuffle(leaders)[0], true);
      }
    };

    return (
      <ScreenWrapper>
        <ScrollView contentContainerStyle={styles.scroll}>
          <ThemedText variant="caption" color="secondary" style={styles.centerText}>
            Round {round} · Vote {voterIndex + 1} of {alive.length}
          </ThemedText>
          {tiedIds && (
            <ThemedText style={[styles.gap, styles.centerText]}>
              Tie! Vote again, only between{" "}
              {tiedIds
                .map((id) => game.players.find((p) => p.id === id)?.name)
                .join(" and ")}
              .
            </ThemedText>
          )}
          <ThemedText variant="heading" style={[styles.gap, styles.centerText]}>
            {voter.name}, who do you eliminate?
          </ThemedText>
          {targets.map((p) => (
            <ThemedButton
              key={p.id}
              style={styles.orderRow}
              variant={selected === p.id ? "primary" : "outline"}
              onPress={() => setSelected(p.id)}
            >
              {p.name}
            </ThemedButton>
          ))}
          <ThemedButton
            style={styles.gap}
            variant={selected ? "primary" : "disabled"}
            onPress={confirmVote}
          >
            {isLastVoter ? "Confirm and count the votes" : "Confirm and pass on"}
          </ThemedButton>
        </ScrollView>
      </ScreenWrapper>
    );
  }

  // ----- Elimination --------------------------------------------------------

  if (phase === "eliminated") {
    const out = game.players.find((p) => p.id === eliminatedId)!;
    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ThemedText variant="heading" style={styles.centerText}>
            {out.name} is out
          </ThemedText>
          {pickedAtRandom && (
            <ThemedText style={[styles.gap, styles.centerText]}>
              The vote was tied again, so {out.name} was picked at random.
            </ThemedText>
          )}
          <Card style={[styles.wordCard, styles.gap]}>
            <ThemedText variant="heading" color="greyWhite" style={styles.centerText}>
              {out.name} was {ROLE_LABEL[out.role]}
            </ThemedText>
          </Card>
          <ThemedButton
            onPress={() =>
              out.role === "misterWhite"
                ? setPhase("mrWhiteGuess")
                : afterElimination(game)
            }
          >
            {out.role === "misterWhite" ? "Guess the word" : "Continue"}
          </ThemedButton>
        </View>
      </ScreenWrapper>
    );
  }

  // ----- Mister White's last chance ----------------------------------------

  if (phase === "mrWhiteGuess") {
    const submit = () => {
      if (!guess.trim()) return;
      if (isGuessCorrect(game, guess)) {
        setWinner("misterWhite");
        setPhase("gameOver");
      } else {
        setGuessWrong(true);
      }
    };

    return (
      <ScreenWrapper>
        <View style={styles.center}>
          <ThemedText variant="heading" style={styles.centerText}>
            Mister White, one last chance
          </ThemedText>
          {guessWrong ? (
            <>
              <ThemedText style={[styles.gap, styles.centerText]}>
                Wrong guess. The game goes on.
              </ThemedText>
              <ThemedButton onPress={() => afterElimination(game)}>
                Continue
              </ThemedButton>
            </>
          ) : (
            <>
              <ThemedText style={[styles.gap, styles.centerText]}>
                {"Guess the civilians' word to win the game on the spot."}
              </ThemedText>
              <TextInput
                style={[
                  styles.guessInput,
                  { borderColor: theme.secondary, color: theme.secondary },
                ]}
                value={guess}
                onChangeText={setGuess}
                placeholder="The civilians' word"
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={submit}
              />
              <ThemedButton
                style={styles.gap}
                variant={guess.trim() ? "primary" : "disabled"}
                onPress={submit}
              >
                Validate my guess
              </ThemedButton>
            </>
          )}
        </View>
      </ScreenWrapper>
    );
  }

  // ----- Game over ----------------------------------------------------------

  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ThemedText variant="title" style={styles.centerText}>
          {winner === "civilians"
            ? "Civilians win"
            : winner === "misterWhite"
              ? "Mister White wins"
              : "The infiltrators win"}
        </ThemedText>
        <ThemedText style={[styles.gap, styles.centerText]}>
          Civilians: {game.pair.civilian}. Undercover: {game.pair.undercover}.
        </ThemedText>
        {game.players.map((p) => (
          <Card key={p.id} style={styles.orderRow} horizontalAlign="flex-start">
            <ThemedText color="greyWhite">
              {p.name}: {ROLE_LABEL[p.role]}
              {p.alive ? "" : " (out)"}
            </ThemedText>
          </Card>
        ))}
        <ThemedButton style={styles.gap} onPress={replay}>
          Replay with the same players
        </ThemedButton>
        <ThemedButton variant="outline" onPress={backToLobby}>
          Back to the lobby
        </ThemedButton>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  scroll: { padding: 24 },
  centerText: { textAlign: "center" },
  gap: { marginVertical: 16 },
  wordCard: { paddingVertical: 24, minWidth: 220 },
  orderRow: { marginBottom: 8 },
  guessInput: {
    alignSelf: "stretch",
    borderWidth: 3,
    borderRadius: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: "NextSunday",
  },
});
