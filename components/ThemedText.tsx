import { Colors } from "@/constants/Colors";
import { useThemeColors } from "@/hooks/useThemeColors";
import { useFonts } from "expo-font";
import { StyleSheet, Text, TextProps } from "react-native";
const ImportFont = () => {
  const [loaded] = useFonts({
    comicy: require("../assets/fonts/comicy/Comicy.ttf"),
    nextSunday: require("../assets/fonts/next_sunday/Next_Sunday.ttf"),
  });
  if (!loaded) {
    return null;
  }
};

const styles = StyleSheet.create({
  title: {
    fontFamily: "comicy",
    fontSize: 40,
  },
  body1: {
    fontFamily: "NextSunday",
    fontSize: 14,
  },
});
export type ThemedTextProps = TextProps & {
  variant?: keyof typeof styles;
  color?: keyof (typeof Colors)["light"];
};

export function ThemedText({
  variant,
  color,
  style,
  ...rest
}: ThemedTextProps) {
  const colors = useThemeColors();
  ImportFont();
  return (
    <Text
      style={[
        styles[variant ?? "body1"],
        { color: colors[color ?? "primary"] },
        style,
      ]}
      {...rest}
    ></Text>
  );
}
