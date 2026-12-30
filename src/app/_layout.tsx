import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { startSession, useSession } from '../data/session';
import { useStore } from '../data/store';
import { useAppUpdates } from '../data/appUpdates';
import { useAppEffects } from '../data/useAppEffects';
import { usePalette } from '../theme/theme';

function useHydrated() {
  const [done, setDone] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    if (done) return;
    return useStore.persist.onFinishHydration(() => setDone(true));
  }, [done]);
  return done;
}

function AppStack() {
  const p = usePalette();
  const status = useSession((s) => s.status);
  useAppEffects();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: p.bg }}>
        <ActivityIndicator color={p.accent} />
      </View>
    );
  }

  const inApp = status === 'ready' || status === 'demo';
  return (
    <>
      <StatusBar style={p.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }}>
        <Stack.Protected guard={inApp} redirectTo={status === 'signedOut' ? 'sign-in' : 'setup'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="event/[id]" />
          <Stack.Screen name="list/[id]" />
          <Stack.Screen name="meals" />
          <Stack.Screen name="jobs" />
          <Stack.Screen name="checkin" />
          <Stack.Screen name="map" />
          <Stack.Screen name="sync" />
          <Stack.Screen name="family" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'signedOut'}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        <Stack.Protected guard={status === 'needsFamily'}>
          <Stack.Screen name="setup" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  useAppUpdates();
  const hydrated = useHydrated();
  useEffect(() => {
    if (hydrated) startSession();
  }, [hydrated]);
  return <SafeAreaProvider>{hydrated ? <AppStack /> : null}</SafeAreaProvider>;
}
