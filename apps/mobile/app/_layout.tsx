import { ThemeProvider, useTheme } from '@log/design';
import { fonts } from '@log/design/fonts';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationTheme, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Appearance } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OpenFailure } from '../features/shell/OpenFailure';
import { openWorkout } from '../features/shell/WorkoutBar';
import { startAccount } from '../lib/account';
import { startAlerts } from '../lib/alerts';
import { LAB } from '../lib/lab';
import { sweepMedia } from '../lib/media';
import { boot, settings } from '../lib/boot';
import { useResource } from '../lib/live';

void SplashScreen.preventAutoHideAsync();

function Screens() {
  const { c, scheme, reduceMotion } = useTheme();
  const router = useRouter();
  // A workout that was running when the app closed is simply there again.
  useEffect(() => openWorkout(router), [router]);
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  // Without this the space behind a sliding screen stays white in dark mode.
  const navigation = { ...base, colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, border: c.border, primary: c.accent } };
  return (
    <NavigationTheme value={navigation}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        {/* One logger, however many links ask for it: a second one below would redraw with every tick. */}
        <Stack.Screen name="workout/index" dangerouslySingular options={{ animation: reduceMotion ? 'fade' : 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="workout/save" options={{ gestureEnabled: false }} />
        <Stack.Screen name="workout/done/[id]" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="workouts/edit" options={{ animation: reduceMotion ? 'fade' : 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="routines/edit" options={{ animation: reduceMotion ? 'fade' : 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Screen name="exercises/pick" options={{ animation: reduceMotion ? 'fade' : 'slide_from_bottom' }} />
        <Stack.Screen name="exercises/own" options={{ animation: reduceMotion ? 'fade' : 'slide_from_bottom', gestureEnabled: false }} />
        <Stack.Protected guard={LAB}><Stack.Screen name="lab" /></Stack.Protected>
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
    startAccount();
    startAlerts();
    // Not worth making the first screen wait.
    setTimeout(sweepMedia, 5000);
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
