import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

import AuthToggleTabs from '../../components/auth/AuthToggleTabs';
import AuthFormFields from '../../components/auth/AuthFormFields';
import SocialLoginButtons from '../../components/auth/SocialLoginButtons';
import EmailConfirmationView from '../../components/auth/EmailConfirmationView';
import {
  signIn,
  signUp,
  signInWithGoogle,
  signInWithApple,
  isAppleSignInAvailable,
} from '../../services/auth/authService';
import { getLocale, setLanguage, t } from '../../i18n';
import logger from '../../lib/logger';
import { AuthMode } from '../../types/auth';
import { colors, fonts, radii } from '../../theme';

// All optional: the native sign-in screen uses none of them. The web version passes them when it
// asks a guest to sign up.
type Props = {
  initialMode?: AuthMode;
  // Why an account is needed, shown in place of the tagline
  message?: string;
  // Runs before each sign-in or sign-up attempt
  onAttempt?: () => Promise<void>;
  // Shows a "Keep browsing" link
  onDismiss?: () => void;
};

export default function AuthScreen({ initialMode = 'signin', message, onAttempt, onDismiss }: Props) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [locale, setLocale] = useState<'vi' | 'en'>(getLocale());
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    isAppleSignInAvailable().then((available) => {
      if (active) setAppleAvailable(available);
    });
    return () => {
      active = false;
    };
  }, []);

  function clearError() {
    setErrorMessage(null);
  }

  function handleModeChange(next: AuthMode) {
    clearError();
    setMode(next);
  }

  function handleBackToSignIn() {
    setShowConfirmation(false);
    setEmail('');
    setPassword('');
    clearError();
    setMode('signin');
  }

  async function handleToggleLanguage() {
    const next = locale === 'vi' ? 'en' : 'vi';
    await setLanguage(next);
    setLocale(next);
  }

  async function handleSubmit() {
    clearError();
    setLoading(true);
    await onAttempt?.();

    if (mode === 'signin') {
      const { data: session, error } = await signIn({ email, password });
      setLoading(false);

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      logger.info('signIn successful', { userId: session?.user?.id });
      // TODO: navigate to home screen
      return;
    }

    const { data: session, error } = await signUp({ email, password });
    setLoading(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    if (session === null) {
      // Email confirmation required — session not issued yet
      setShowConfirmation(true);
      return;
    }

    logger.info('signUp successful — session issued immediately', { userId: session.user?.id });
    // TODO: navigate to home screen
  }

  async function handleGooglePress() {
    clearError();
    setLoading(true);
    await onAttempt?.();
    const { error } = await signInWithGoogle();
    setLoading(false);
    if (error) {
      setErrorMessage(error.message);
    }
  }

  async function handleApplePress() {
    clearError();
    setLoading(true);
    await onAttempt?.();
    const { error } = await signInWithApple();
    setLoading(false);
    if (error) {
      setErrorMessage(error.message);
    }
  }

  return (
    <View style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <StatusBar style="dark" />

        <Text style={styles.logo}>Bridee</Text>
        <Text style={[styles.tagline, message ? styles.message : null]}>
          {message ?? 'Find your perfect dress'}
        </Text>

        {showConfirmation ? (
          <EmailConfirmationView onBackToSignIn={handleBackToSignIn} />
        ) : (
          <WebFormColumn>
            <AuthToggleTabs mode={mode} onModeChange={handleModeChange} />

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <AuthFormFields
              mode={mode}
              email={email}
              password={password}
              loading={loading}
              onEmailChange={setEmail}
              onPasswordChange={setPassword}
              onSubmit={handleSubmit}
            />

            <SocialLoginButtons
              loading={loading}
              onGooglePress={handleGooglePress}
              onApplePress={handleApplePress}
              showApple={appleAvailable}
            />
          </WebFormColumn>
        )}

        {onDismiss ? (
          <TouchableOpacity testID="auth-keep-browsing" style={styles.dismiss} onPress={onDismiss} activeOpacity={0.7}>
            <Text style={styles.dismissText}>{t('guest.keep_browsing')}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>

      <TouchableOpacity style={styles.langToggle} onPress={handleToggleLanguage} activeOpacity={0.7}>
        <Ionicons name="language-outline" size={15} color={colors.accent} />
        <Text style={styles.langToggleText}>{locale.toUpperCase()}</Text>
      </TouchableOpacity>
    </View>
  );
}

// Web: one column of full-width fields, capped so it reads well on a desktop screen.
// Native keeps the original layout (no wrapper).
function WebFormColumn({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== 'web') return <>{children}</>;
  return <View style={styles.webFormColumn}>{children}</View>;
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  webFormColumn: {
    width: '100%',
    maxWidth: 400,
  },
  container: {
    flexGrow: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logo: {
    fontSize: 42,
    fontFamily: fonts.serif700,
    color: colors.accent,
    letterSpacing: 2,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: fonts.sans400,
    fontSize: 16,
    color: colors.textMuted,
    marginBottom: 40,
  },
  message: {
    maxWidth: 340,
    lineHeight: 23,
    textAlign: 'center',
    color: colors.text,
    marginBottom: 24,
  },
  dismiss: {
    marginTop: 20,
    padding: 8,
  },
  dismissText: {
    fontFamily: fonts.sans600,
    fontSize: 14,
    color: colors.textMuted,
  },
  errorBox: {
    width: '100%',
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    borderRadius: radii.card,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: colors.error,
    fontFamily: fonts.sans400,
    fontSize: 14,
  },
  langToggle: {
    position: 'absolute',
    top: 52,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.accent,
    backgroundColor: colors.canvas,
  },
  langToggleText: {
    fontSize: 13,
    fontFamily: fonts.sans600,
    color: colors.accent,
  },
});
