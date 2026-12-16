import Card from "@/components/Card";
import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import wordsData from "@/constants/words.json";
import { useThemeColors } from "@/hooks/useThemeColors";
import { MAX_NAME_LENGTH, MAX_PLAYERS } from "@/lib/game";
import { loadLobby, saveLobby } from "@/lib/storage";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

type Player = { id: string; name: string };
type SpecialRole = "undercover" | "misterWhite";

const ALL_THEME_IDS = wordsData.themes.map((t) => t.id);

let nextId = 0;
const makeId = () => `p${Date.now()}-${nextId++}`;

type StepperProps = {
  label: string;
  value: number;
  canDecrement: boolean;
  canIncrement: boolean;
  onDecrement: () => void;
  onIncrement: () => void;
};

function RoleStepper({
  label,
  value,
  canDecrement,
  canIncrement,
  onDecrement,
  onIncrement,
}: StepperProps) {
  return (
    <View style={styles.roleRow}>
      <ThemedText>{label}</ThemedText>
      <View style={styles.counterBtns}>
        <ThemedButton
          style={styles.stepBtn}
          variant={canDecrement ? "primary" : "disabled"}
          onPress={onDecrement}
        >
          -
        </ThemedButton>
        <ThemedText variant="heading" style={styles.stepValue}>
          {value}
        </ThemedText>
        <ThemedButton
          style={styles.stepBtn}
          variant={canIncrement ? "primary" : "disabled"}
          onPress={onIncrement}
        >
          +
        </ThemedButton>
      </View>
    </View>
  );
}

export default function SetupScreen() {
  const theme = useThemeColors();
  const router = useRouter();
  const [selectedThemes, setSelectedThemes] = useState<string[]>(ALL_THEME_IDS);
  const [inputValue, setInputValue] = useState("");
  const [roles, setRoles] = useState({ undercover: 0, misterWhite: 0 });
  const [players, setPlayers] = useState<Player[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Restore the last lobby once, when the screen opens.
  useEffect(() => {
    let cancelled = false;
    loadLobby(ALL_THEME_IDS).then((saved) => {
      if (cancelled) return;
      if (saved) {
        setPlayers(saved.names.map((name) => ({ id: makeId(), name })));
        setRoles({
          undercover: saved.undercover,
          misterWhite: saved.misterWhite,
        });
        setSelectedThemes(saved.themeIds);
      }
      setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save every change, but only after the restore: otherwise the empty
  // defaults would overwrite what was stored.
  useEffect(() => {
    if (!hydrated) return;
    saveLobby({
      names: players.map((p) => p.name),
      undercover: roles.undercover,
      misterWhite: roles.misterWhite,
      themeIds: selectedThemes,
    });
  }, [hydrated, players, roles, selectedThemes]);

  const toggleTheme = (id: string) => {
    setSelectedThemes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  };

  const toggleAll = () => {
    setSelectedThemes((prev) =>
      prev.length === ALL_THEME_IDS.length ? [] : ALL_THEME_IDS,
    );
  };
  const allSelected = selectedThemes.length === ALL_THEME_IDS.length;

  const specialRoles = roles.undercover + roles.misterWhite;
  const maxSpecialRoles = Math.max(0, players.length - 2); // keep at least 2 civilians

  const increment = (role: SpecialRole) => {
    setRoles((prev) => {
      if (prev.undercover + prev.misterWhite >= maxSpecialRoles) return prev;
      return { ...prev, [role]: prev[role] + 1 };
    });
  };

  const decrement = (role: SpecialRole) => {
    setRoles((prev) => ({ ...prev, [role]: Math.max(0, prev[role] - 1) }));
  };

  const isFull = players.length >= MAX_PLAYERS;

  const addPlayer = () => {
    const name = inputValue.trim();
    if (!name || isFull) return;
    setPlayers((prev) => [...prev, { id: makeId(), name }]);
    setInputValue("");
  };

  const removePlayer = (id: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const updateName = (id: string, name: string) => {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const hasDuplicateNames =
    new Set(players.map((p) => p.name.trim().toLowerCase())).size !==
    players.length;

  // One message telling the player what to do next, or null when ready.
  const startHint = (() => {
    if (players.length < 3) return "Add at least 3 players to start.";
    if (players.some((p) => p.name.trim().length === 0))
      return "Give every player a name, or remove the empty ones.";
    if (hasDuplicateNames)
      return "Two players have the same name. Rename one of them.";
    if (roles.undercover < 1)
      return roles.misterWhite > 0
        ? "Mister White needs at least 1 Undercover. Press + next to Undercover."
        : "Add at least 1 Undercover with the + button.";
    if (specialRoles > maxSpecialRoles)
      return "Too many special roles: at least 2 civilians are needed. Remove a role or add a player.";
    if (selectedThemes.length < 1) return "Pick at least one theme.";
    return null;
  })();
  const canStart = startHint === null;

  const handleStart = () => {
    if (!canStart) return;
    router.push({
      pathname: "/gameScreen",
      params: {
        players: JSON.stringify(players.map((p) => p.name.trim())),
        undercover: roles.undercover,
        misterWhite: roles.misterWhite,
        themes: JSON.stringify(selectedThemes),
      },
    });
  };

  const header = (
    <View>
      <View style={styles.titleContainer}>
        <ThemedText variant="title">Lobby</ThemedText>
      </View>

      <ThemedText variant="heading">Roles</ThemedText>
      <RoleStepper
        label="Undercover"
        value={roles.undercover}
        canDecrement={roles.undercover > 0}
        canIncrement={specialRoles < maxSpecialRoles}
        onDecrement={() => decrement("undercover")}
        onIncrement={() => increment("undercover")}
      />
      <RoleStepper
        label="Mister White"
        value={roles.misterWhite}
        canDecrement={roles.misterWhite > 0}
        canIncrement={specialRoles < maxSpecialRoles}
        onDecrement={() => decrement("misterWhite")}
        onIncrement={() => increment("misterWhite")}
      />
      <ThemedText variant="caption" color="secondary">
        {players.length < 3
          ? "Add players first: roles unlock with 3 players or more."
          : `Special roles: ${specialRoles}/${maxSpecialRoles} (at least 2 civilians are always needed)`}
      </ThemedText>

      <View style={styles.themeHeader}>
        <ThemedText variant="heading">Thèmes</ThemedText>
        <ThemedButton
          variant={allSelected ? "primary" : "outline"}
          onPress={toggleAll}
        >
          {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
        </ThemedButton>
      </View>
      <View style={styles.themeGrid}>
        {wordsData.themes.map((item) => (
          <ThemedButton
            key={item.id}
            variant={selectedThemes.includes(item.id) ? "primary" : "outline"}
            onPress={() => toggleTheme(item.id)}
            style={styles.themeChip}
          >
            {item.label}
          </ThemedButton>
        ))}
      </View>

      <ThemedText variant="heading" style={styles.sectionGap}>
        Players ({players.length})
      </ThemedText>
      <View style={styles.inputRow}>
        <TextInput
          style={[
            styles.input,
            { borderColor: theme.secondary, color: theme.secondary },
          ]}
          value={inputValue}
          onChangeText={setInputValue}
          placeholder={isFull ? `Maximum ${MAX_PLAYERS} players` : "Player name"}
          placeholderTextColor="#5b7496"
          maxLength={MAX_NAME_LENGTH}
          editable={!isFull}
          returnKeyType="done"
          blurOnSubmit={false} // keep the keyboard open to add the next name
          onSubmitEditing={addPlayer}
        />
        <ThemedButton
          variant={inputValue.trim() && !isFull ? "primary" : "disabled"}
          onPress={addPlayer}
        >
          Add
        </ThemedButton>
      </View>
    </View>
  );

  return (
    <ScreenWrapper>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        {/* Everything scrolls together; the Play button stays visible below. */}
        <FlatList
          data={players}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          renderItem={({ item, index }) => (
            <View style={styles.playerRow}>
              <Card style={styles.specificCard} horizontalAlign="flex-start">
                <TextInput
                  style={[styles.nameInput, { color: theme.greyWhite }]}
                  value={item.name}
                  onChangeText={(text) => updateName(item.id, text)}
                  placeholder={`Player ${index + 1}`}
                  placeholderTextColor="#8fa3bf"
                  maxLength={MAX_NAME_LENGTH}
                />
              </Card>
              <ThemedButton
                variant="danger"
                style={styles.removeBtn}
                onPress={() => removePlayer(item.id)}
              >
                x
              </ThemedButton>
            </View>
          )}
        />

        <View style={styles.footer}>
          {startHint && (
            <ThemedText variant="caption" style={styles.startHint}>
              {startHint}
            </ThemedText>
          )}
          <ThemedButton
            onPress={handleStart}
            variant={canStart ? "primary" : "disabled"}
          >
            Play
          </ThemedButton>
        </View>
      </KeyboardAvoidingView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  listContent: { padding: 24, paddingBottom: 8 },
  titleContainer: {
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  roleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginVertical: 6,
  },
  counterBtns: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepBtn: { width: 44, paddingHorizontal: 0 },
  stepValue: { minWidth: 32, textAlign: "center" },
  themeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 24,
    marginBottom: 10,
  },
  themeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  themeChip: { paddingHorizontal: 12, paddingVertical: 8 },
  sectionGap: { marginTop: 24 },
  inputRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
    marginBottom: 16,
    height: 44,
  },
  input: {
    flex: 1,
    borderWidth: 3,
    borderRadius: 5,
    paddingHorizontal: 12,
    fontFamily: "NextSunday",
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  specificCard: { flex: 1, margin: 0 },
  nameInput: { fontFamily: "NextSunday", flex: 1, alignSelf: "stretch" },
  removeBtn: { width: 44, paddingHorizontal: 0 },
  footer: { paddingHorizontal: 24, paddingBottom: 16, paddingTop: 8 },
  startHint: { textAlign: "center", marginBottom: 8 },
});
