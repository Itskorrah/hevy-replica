import { ThemeProvider, useTheme } from '@log/design';
import { fonts } from '@log/design/fonts';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

function Screens() {
  const { c, scheme } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  // Without this the space behind a sliding screen stays white in dark mode.
  const navigation = { ...base, colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.accent } };
  return (
    <NavigationTheme value={navigation}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} />
    </NavigationTheme>
  );
}

export default function Layout() {
  const [ready] = useFonts(fonts);
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider><Screens /></ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
