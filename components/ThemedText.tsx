import { Colors } from "@/constants/Colors";
import { useThemeColors } from "@/hooks/useThemeColors";
import { ReactNode } from "react";
import { StyleSheet, Text, TextProps } from "react-native";

// Fonts are loaded once in app/_layout.tsx.
const styles = StyleSheet.create({
  title: {
    fontFamily: "Comicy",
    fontSize: 40,
  },
  heading: {
    fontFamily: "Comicy",
    fontSize: 28,
  },
  body1: {
    fontFamily: "NextSunday",
    fontSize: 14,
  },
  caption: {
    fontFamily: "NextSunday",
    fontSize: 12,
  },
  // Comicy has no accented letters, Next Sunday does.
  accentFallback: {
    fontFamily: "NextSunday",
  },
});
export type ThemedTextProps = TextProps & {
  variant?: "title" | "heading" | "body1" | "caption";
  color?: keyof (typeof Colors)["light"];
};

/** The plain text inside children (strings and numbers only). */
function plainText(children: ReactNode): string {
  if (typeof children === "string" || typeof children === "number")
    return String(children);
  if (Array.isArray(children)) return children.map(plainText).join("");
  return "";
}

const hasNonAscii = (text: string) => /[^\x00-\x7F]/.test(text);

export function ThemedText({
  variant,
  color,
  style,
  children,
  ...rest
}: ThemedTextProps) {
  const colors = useThemeColors();
  const usesComicy = variant === "title" || variant === "heading";
  const needsAccents = usesComicy && hasNonAscii(plainText(children));
  return (
    <Text
      style={[
        styles[variant ?? "body1"],
        needsAccents && styles.accentFallback,
        { color: colors[color ?? "primary"] },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
