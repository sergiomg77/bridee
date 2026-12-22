import React, { useEffect, useRef, useState } from 'react';
import { View, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import { NavigationContainer, DefaultTheme, type Theme } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Session } from '@supabase/supabase-js';
import { useFonts } from 'expo-font';
import {
  PlayfairDisplay_500Medium,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import { supabase } from './src/lib/supabase';
import logger from './src/lib/logger';
import { initI18n } from './src/i18n';
import { AuthStack, AppStack } from './src/navigation/AppNavigator';
import { navigationRef } from './src/navigation/navigationRef';
import { getLinking } from './src/navigation/linking';
import { GuestProvider } from './src/guest/GuestContext';
import { takeIntent, type GuestAction } from './src/guest/pendingIntent';
import { colors } from './src/theme';

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent,
    background: colors.canvas,
    card: colors.canvas,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
};

// The web version can be browsed without an account; iOS and Android start at sign-in
const GUESTS_ALLOWED = Platform.OS === 'web';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialAction, setInitialAction] = useState<GuestAction | null>(null);
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_500Medium,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    if (fontError) {
      // The app still works with system fonts, so log and carry on.
      logger.error('App: failed to load fonts', fontError);
    }
  }, [fontError]);

  useEffect(() => {
    Promise.all([
      supabase.auth.getSession(),
      initI18n(),
    ]).then(async ([{ data, error }]) => {
      if (error) {
        logger.error('App: failed to get initial session', error);
      }
      // Web: back from Google or the confirmation email, which always return to "/".
      // Reopen the page the guest was on before the navigator reads the URL.
      if (GUESTS_ALLOWED && data.session) {
        const intent = await takeIntent();
        if (intent) {
          if (window.location.pathname === '/') window.history.replaceState(null, '', intent.path);
          setInitialAction(intent.action);
        }
      }
      setSession(data.session);
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, newSession) => {
      logger.info('Auth state changed', { event });
      setSession(newSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  const isGuest = GUESTS_ALLOWED && !session;
  const ready = !loading && (fontsLoaded || fontError !== null);

  // Web: the server sends a readable copy of public pages (server/pages.ts); drop it once the app can draw
  useEffect(() => {
    if (Platform.OS === 'web' && ready) document.getElementById('prerender')?.remove();
  }, [ready]);

  // Web: signing out goes back to the landing page
  const wasGuest = useRef(isGuest);
  useEffect(() => {
    if (ready && isGuest && !wasGuest.current && navigationRef.isReady()) {
      navigationRef.reset({ index: 0, routes: [{ name: 'Landing' }] });
    }
    if (ready) wasGuest.current = isGuest;
  }, [ready, isGuest]);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <NavigationContainer
          ref={navigationRef}
          theme={navigationTheme}
          linking={getLinking(isGuest)}
          // Web: browser tab title, set with usePageTitle (React Navigation would show the screen's code name)
          documentTitle={{ formatter: (options) => (options?.title ? String(options.title) : 'Bridee') }}
        >
          <GuestProvider isGuest={isGuest} initialAction={initialAction}>
            {session || isGuest ? <AppStack /> : <AuthStack />}
          </GuestProvider>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  loading: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
