import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import { clearLobby } from "@/lib/storage";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

export default function Settings() {
  const router = useRouter();
  const [cleared, setCleared] = useState(false);

  return (
    <ScreenWrapper>
      <View style={styles.container}>
        <ThemedText variant="title">Settings</ThemedText>
        <ThemedText style={styles.gap}>
          Sound options are coming soon.
        </ThemedText>
        <ThemedButton
          variant={cleared ? "disabled" : "outline"}
          onPress={async () => {
            await clearLobby();
            setCleared(true);
          }}
        >
          {cleared ? "Saved players cleared" : "Forget saved players"}
        </ThemedButton>
        <ThemedButton
          style={styles.gap}
          variant="outline"
          onPress={() => router.back()}
        >
          Back
        </ThemedButton>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  gap: { marginVertical: 16 },
});
