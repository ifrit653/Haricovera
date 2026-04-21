import { Gradients } from "@/constants/Colors";
import { useColorScheme } from "react-native";

export function useThemeGradient() {
  const theme = useColorScheme() ?? "light";
  return Gradients[theme];
}
