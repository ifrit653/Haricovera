import { useThemeColors } from "@/hooks/useThemeColors";
import { FlexStyle, StyleSheet, View } from "react-native";

type Props = {
  horizontalAlign?: FlexStyle["justifyContent"];
  verticalAlign?: FlexStyle["alignItems"];
  [key: string]: any;
};
export default function Card({
  children,
  verticalAlign = "center",
  horizontalAlign = "center",
  style,
  ...rest
}: Props) {
  const theme = useThemeColors();
  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: theme.secondary,
          alignItems: verticalAlign,
          justifyContent: horizontalAlign,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    borderRadius: 5,
    paddingHorizontal: 16,
  },
});
