import { useThemeColors } from "@/hooks/useThemeColors";
import { FlexStyle, View, ViewStyle } from "react-native";

const theme = useThemeColors();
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
  return (
    <View
      style={[
        styles,
        { alignItems: verticalAlign, justifyContent: horizontalAlign },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = {
  minHeight: 42,
  borderRadius: 5,
  backgroundColor: theme.secondary,
  paddingHorizontal: 16,
} satisfies ViewStyle;
