import ScreenWrapper from "@/components/ScreenWrapper";
import ThemedButton from "@/components/ThemedButton";
import { ThemedText } from "@/components/ThemedText";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet } from "react-native";

const SECTIONS = [
  {
    title: "The goal",
    text: "Most players are Civilians and share the same secret word. One or more Undercover players have a similar but different word, and they do not know it. Mister White has no word at all.",
  },
  {
    title: "Each round",
    text: "Pass the phone around so everyone sees their word in private. Then, in turn, each player gives one clue about their word without saying it. After the clues, everyone votes in private for the player they suspect.",
  },
  {
    title: "The vote",
    text: "The player with the most votes is out and their role is revealed. If the vote is tied, vote again between the tied players. A second tie is settled at random.",
  },
  {
    title: "Mister White",
    text: "If Mister White is voted out, they get one guess at the Civilians' word. A correct guess wins the game on the spot.",
  },
  {
    title: "Who wins",
    text: "The Civilians win when every Undercover and Mister White is out. The infiltrators win when the Civilians are no longer more numerous than them.",
  },
];

export default function Rules() {
  const router = useRouter();
  return (
    <ScreenWrapper>
      <ScrollView contentContainerStyle={styles.scroll}>
        <ThemedText variant="title" style={styles.title}>
          Rules
        </ThemedText>
        {SECTIONS.map((section) => (
          <ThemedText key={section.title} style={styles.section}>
            <ThemedText variant="heading">{section.title}{"\n"}</ThemedText>
            {section.text}
          </ThemedText>
        ))}
        <ThemedButton variant="outline" onPress={() => router.back()}>
          Back
        </ThemedButton>
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 24 },
  title: { textAlign: "center", marginBottom: 16 },
  section: { marginBottom: 16, lineHeight: 20 },
});
