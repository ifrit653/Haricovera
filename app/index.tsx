import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import { StyleSheet, View } from "react-native";

export default function Index() {
  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <View style={styles.titleContainer}>
          <ThemedText variant="title"> UNDERCOVER </ThemedText>
        </View>
        <View style={styles.menuContainer}>
          <ThemedButton style={styles.menuButton} direction="/setupScreen">
            Play
          </ThemedButton>
          <ThemedButton style={styles.menuButton} direction="/settings">
            Settings
          </ThemedButton>
          <ThemedButton style={styles.menuButton} direction="/rules">
            Rules
          </ThemedButton>
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  titleContainer: {
    marginBottom: 25,
  },
  menuContainer: {},
  menuButton: {
    marginBottom: 15,
  },
});
