// components/ScreenWrapper.tsx
import { Gradients } from "@/constants/Colors";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
export default function ScreenWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LinearGradient
      colors={Gradients.light.main}
      style={[StyleSheet.absoluteFill]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
    >
      <SafeAreaView style={styles.safeArea}>{children}</SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "transparent",
  },
});
