import { Colors } from "@/constants/Colors";
import { Href, Link } from "expo-router";
import {
  Pressable,
  StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { ThemedText, type ThemedTextProps } from "./ThemedText";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "danger"
  | "disabled";

type Props = {
  variant?: ButtonVariant;
  direction?: Href;
  style?: StyleProp<ViewStyle>;
  textVariant?: ThemedTextProps["variant"];
  textColor?: ThemedTextProps["color"];
  [key: string]: any;
};

export default function ThemedButton({
  variant = "primary", // ← default variant
  direction,
  style,
  children,
  textVariant = "body1",
  textColor, // ← no default here, let variant decide
  ...rest
}: Props) {
  const resolvedTextColor = textColor ?? variantTextColor[variant]; // ← variant drives text color

  return direction ? (
    <Link
      href={direction}
      {...rest}
      style={[textStyles, variantTextStyles[variant], style as TextStyle]}
    >
      <ThemedText variant={textVariant} color={resolvedTextColor}>
        {" "}
        {children}{" "}
      </ThemedText>
    </Link>
  ) : (
  <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        viewStyles,
        variantStyles[variant],
        pressed && { opacity: 0.7 },
        style,
      ]}
      {...rest}
      // The "disabled" look must also block presses.
      disabled={variant === "disabled" || rest.disabled}
    >
      <ThemedText
        variant={textVariant}
        color={resolvedTextColor}
        style={{ textAlign: "center" }}
      >
        {children}
      </ThemedText>
  </Pressable>
  );
}

// ── base styles shared by all variants ──────────────────────────────
const sharedStyles = {
  borderRadius: 5,
  paddingHorizontal: 16,
  paddingVertical: 10,
  minHeight: 44,
  justifyContent: "center",
  alignItems: "center",
  boxSizing: "border-box",
} satisfies ViewStyle;

const viewStyles = { ...sharedStyles } satisfies ViewStyle;
const textStyles = {
  textAlign: "center" as const,
  ...sharedStyles,
} satisfies TextStyle;

// ── per-variant view styles ──────────────────────────────────────────
const variantStyles: Record<ButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: Colors.light.secondary,
  },
  secondary: {
    backgroundColor: Colors.light.primary,
  },
  outline: {
    backgroundColor: "transparent",
    borderWidth: 2,
    borderColor: Colors.light.secondary,
  },
  danger: {
    backgroundColor: "transparent",
    borderColor: Colors.light.primary,
    borderWidth: 2,
  },
  disabled: {
    backgroundColor: "transparent",
    borderColor: Colors.light.secondary,
    borderWidth: 2,
  },
};

// ── per-variant text styles (for Link) ───────────────────────────────
const variantTextStyles: Record<ButtonVariant, TextStyle> = {
  primary: { backgroundColor: Colors.light.secondary },
  secondary: { backgroundColor: Colors.light.primary },
  outline: { backgroundColor: "transparent" },
  danger: { backgroundColor: "transparent", color: Colors.light.primary },
  disabled: {},
};

// ── per-variant default text color ───────────────────────────────────
const variantTextColor: Record<ButtonVariant, ThemedTextProps["color"]> = {
  primary: "greyWhite",
  secondary: "greyWhite",
  outline: "secondary", // ← dark text on transparent bg
  danger: "primary",
  disabled: "secondary",
};
