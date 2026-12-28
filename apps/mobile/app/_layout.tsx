import { ThemeProvider, useTheme } from '@log/design';
import { fonts } from '@log/design/fonts';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationTheme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OpenFailure } from '../features/shell/OpenFailure';
import { boot, settings } from '../lib/boot';
import { useResource } from '../lib/live';

void SplashScreen.preventAutoHideAsync();

function Screens() {
  const { c, scheme } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  // Without this the space behind a sliding screen stays white in dark mode.
  const navigation = { ...base, colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.accent } };
  return (
    <NavigationTheme value={navigation}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="gallery/index" />
          <Stack.Screen name="gallery/[page]" />
          <Stack.Screen name="proofs" />
        </Stack.Protected>
      </Stack>
    </NavigationTheme>
  );
}

function Themed() {
  const { theme } = useResource(settings);
  const scheme = theme === 'light' || theme === 'dark' ? theme : 'system';
  // The system's own dialogs, pickers and keyboards follow the same choice.
  useEffect(() => Appearance.setColorScheme(scheme === 'system' ? 'unspecified' : scheme), [scheme]);
  return (
    <ThemeProvider scheme={scheme}>
      <Screens />
    </ThemeProvider>
  );
}

function start(): { error?: unknown } {
  try {
    boot();
    return {};
  } catch (error) {
    console.error(error);
    return { error };
  }
}

export default function Layout() {
  const [fontsReady] = useFonts(fonts);
  const [state, setState] = useState(start);
  useEffect(() => {
    if (fontsReady) void SplashScreen.hideAsync();
  }, [fontsReady]);
  if (!fontsReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {state.error === undefined ? (
          <Themed />
        ) : (
          <ThemeProvider>
            <OpenFailure error={state.error} onRetry={() => setState(start())} />
          </ThemeProvider>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
