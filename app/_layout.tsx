// app/_layout.tsx
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Keep the splash screen visible until the fonts are ready.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Font family names are case-sensitive: these exact keys are the ones
  // used in ThemedText and in the screens' StyleSheets.
  const [loaded, error] = useFonts({
    Comicy: require("../assets/fonts/comicy/Comicy.ttf"),
    NextSunday: require("../assets/fonts/next_sunday/Next_Sunday.ttf"),
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  // If loading fails, render anyway with the system font instead of a blank screen.
  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  );
}
