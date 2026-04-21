import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import { StyleSheet, View } from "react-native";

export default function Settings() {
  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <View style={styles.row}>
          <ThemedText>SFX</ThemedText> <ThemedButton>+</ThemedButton>{" "}
          <ThemedButton> - </ThemedButton>
        </View>
        <View style={styles.row}>
          <ThemedText>Volume</ThemedText> <ThemedButton>+</ThemedButton>{" "}
          <ThemedButton> - </ThemedButton>
        </View>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  row: {},
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
