import Card from "@/components/Card";
import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import { Colors } from "@/constants/Colors";
import wordsData from "@/constants/words.json";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  TextInput,
  View,
} from "react-native";
const theme = useThemeColors();
type Player = {
  id: string;
  name: string;
};
const ALL_THEME_IDS = wordsData.themes.map((t) => t.id);

export default function SetupScreen() {
  const [selectedThemes, setSelectedThemes] = useState<string[]>(ALL_THEME_IDS); // ← all selected by default
  const router = useRouter();
  const [inputValue, setInputValue] = useState("");
  const [roles, setRoles] = useState({ undercover: 0, misterWhite: 0 });
  const [players, setPlayers] = useState<Player[]>([]);

  const toggleTheme = (id: string) => {
    setSelectedThemes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );
  };

  const toggleAll = () => {
    setSelectedThemes(
      (prev) => (prev.length === ALL_THEME_IDS.length ? [] : ALL_THEME_IDS), // ← toggle all/none
    );
  };
  const allSelected = selectedThemes.length === ALL_THEME_IDS.length;
  const increment = (role: "undercover" | "misterWhite") => {
    setRoles((prev) => {
      const total = prev.undercover + prev.misterWhite;
      if (total >= players.length - 2) return prev;
      return { ...prev, [role]: prev[role] + 1 };
    });
  };

  const decrement = (role: "undercover" | "misterWhite") => {
    setRoles((prev) => ({ ...prev, [role]: Math.max(0, prev[role] - 1) }));
  };

  const addPlayer = () => {
    if (!inputValue.trim()) return;
    setPlayers((prev) => [
      ...prev,
      { id: Date.now().toString(), name: inputValue.trim() },
    ]);
    setInputValue("");
  };

  const removePlayer = (id: string) => {
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  };

  const updateName = (id: string, name: string) => {
    setPlayers((prev) => prev.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const canStart =
    players.length >= 3 &&
    players.every((p) => p.name.trim().length > 0) &&
    roles.undercover >= 1 &&
    roles.undercover + roles.misterWhite <= players.length - 2 &&
    selectedThemes.length >= 1; // ← at least one theme selected

  const handleStart = () => {
    if (!canStart) return;
    router.push({
      pathname: "/gameScreen",
      params: {
        players: JSON.stringify(players.map((p) => p.name.trim())),
        undercover: roles.undercover,
        misterWhite: roles.misterWhite,
        themes: JSON.stringify(selectedThemes), // ← pass selected theme ids
      },
    });
  };

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.flex}
        >
          {/* Role counters */}
          <View>
            <View style={styles.titleContainer}>
              <ThemedText variant="title">Lobby</ThemedText>
            </View>

            <ThemedText>Number of:</ThemedText>

            <View style={styles.roleRow}>
              <ThemedText>Undercover: {roles.undercover}</ThemedText>
              <View style={styles.counterBtns}>
                <ThemedButton onPress={() => decrement("undercover")}>
                  -
                </ThemedButton>
                <ThemedButton onPress={() => increment("undercover")}>
                  +
                </ThemedButton>
              </View>
            </View>

            <View style={styles.roleRow}>
              <ThemedText>Mister White: {roles.misterWhite}</ThemedText>
              <View style={styles.counterBtns}>
                <ThemedButton onPress={() => decrement("misterWhite")}>
                  -
                </ThemedButton>
                <ThemedButton onPress={() => increment("misterWhite")}>
                  +
                </ThemedButton>
              </View>
            </View>
          </View>
          {/* Theme selector */}
          <View style={styles.themeSection}>
            <View style={styles.themeHeader}>
              <ThemedText>Thèmes:</ThemedText>
              {/* Select all shortcut */}
              <ThemedButton
                variant={allSelected ? "primary" : "outline"}
                onPress={toggleAll}
              >
                {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
              </ThemedButton>
            </View>

            <View style={styles.themeGrid}>
              {wordsData.themes.map((theme) => (
                <ThemedButton
                  key={theme.id}
                  variant={
                    selectedThemes.includes(theme.id) ? "primary" : "outline"
                  }
                  onPress={() => toggleTheme(theme.id)}
                  style={styles.themeChip}
                >
                  {theme.label}
                </ThemedButton>
              ))}
            </View>
          </View>
          {/* Add player input */}
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={inputValue}
              onChangeText={setInputValue}
              placeholder="Player name"
              placeholderTextColor="#5b7496"
            />
            <ThemedButton onPress={addPlayer}>Add</ThemedButton>
          </View>

          {/* Player list */}
          <FlatList
            data={players}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <View style={styles.playerRow}>
                <Card style={styles.specificCard}>
                  <TextInput
                    style={styles.nameInput}
                    value={item.name}
                    onChangeText={(text) => updateName(item.id, text)}
                    placeholder={`Player ${index + 1}`}
                  />
                </Card>

                <ThemedButton
                  variant="danger"
                  onPress={() => removePlayer(item.id)}
                >
                  x
                </ThemedButton>
              </View>
            )}
          />

          <ThemedButton
            onPress={handleStart}
            disabled={!canStart}
            variant={canStart ? "primary" : "disabled"}
          >
            Play
          </ThemedButton>
        </KeyboardAvoidingView>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1, padding: 24 },
  roleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  counterBtns: { flexDirection: "row", gap: 8 },
  inputRow: { flexDirection: "row", gap: 10, marginBottom: 20, maxHeight: 42 },
  input: {
    flex: 1,
    borderWidth: 3,
    borderRadius: 5,
    borderColor: Colors.light.secondary,
    paddingHorizontal: 12,
  },
  playerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    justifyContent: "space-between",
    minHeight: 42,
  },
  nameInput: {
    color: theme.greyWhite,
    fontFamily: "NextSunday",
    flex: 1,
    justifyContent: "flex-start",
  },
  specificCard: {
    margin: 0,
  },
  titleContainer: {
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  themeSection: {
    marginBottom: 20,
  },
  themeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap", // ← chips wrap to next line automatically
    gap: 8,
  },
  themeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
});
