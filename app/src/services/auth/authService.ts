import { Session } from '@supabase/supabase-js';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import * as AppleAuthentication from 'expo-apple-authentication';
import * as Crypto from 'expo-crypto';
import { Platform } from 'react-native';

import { supabase } from '../../lib/supabase';
import logger from '../../lib/logger';
import { t } from '../../i18n';
import { AuthFormData, AuthResult } from '../../types/auth';

WebBrowser.maybeCompleteAuthSession();

function validateAuthForm(data: AuthFormData): Error | null {
  if (!data.email || !data.email.includes('@')) {
    return new Error(t('auth.invalid_email'));
  }
  if (!data.password || data.password.length < 6) {
    return new Error(t('auth.short_password'));
  }
  return null;
}

export async function signIn(data: AuthFormData): Promise<AuthResult<Session>> {
  const validationError = validateAuthForm(data);
  if (validationError) {
    return { data: null, error: validationError };
  }

  try {
    logger.info('signIn called', { email: data.email });
    const { data: result, error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (error) {
      logger.error('signIn failed', error);
      return { data: null, error };
    }

    return { data: result.session, error: null };
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Sign in failed.');
    logger.error('signIn unexpected error', error);
    return { data: null, error };
  }
}

export async function signUp(data: AuthFormData): Promise<AuthResult<Session>> {
  const validationError = validateAuthForm(data);
  if (validationError) {
    return { data: null, error: validationError };
  }

  try {
    logger.info('signUp called', { email: data.email });
    const { data: result, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      // Web: the confirmation link comes back to this site
      ...(Platform.OS === 'web' && typeof window !== 'undefined'
        ? { options: { emailRedirectTo: window.location.origin } }
        : {}),
    });

    if (error) {
      logger.error('signUp failed', error);
      return { data: null, error };
    }

    return { data: result.session, error: null };
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Sign up failed.');
    logger.error('signUp unexpected error', error);
    return { data: null, error };
  }
}

export async function signInWithGoogle(): Promise<AuthResult> {
  try {
    logger.info('signInWithGoogle called');

    // Web: plain redirect to Google and back to this site. The Supabase client reads the
    // session from the URL when the page loads again (detectSessionInUrl on web).
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) {
        logger.error('signInWithGoogle (web): OAuth redirect failed', error);
        return { data: null, error };
      }
      return { data: null, error: null };
    }

    const redirectUrl = AuthSession.makeRedirectUri({
      scheme: 'bridee',
      path: 'auth/callback',
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        skipBrowserRedirect: true,
      },
    });

    if (error || !data.url) {
      logger.error('signInWithGoogle: OAuth URL generation failed', error);
      return { data: null, error: error ?? new Error('Failed to get OAuth URL') };
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUrl);

    if (result.type !== 'success') {
      logger.info('signInWithGoogle: user cancelled or failed', { type: result.type });
      return { data: null, error: null };
    }

    // Supabase returns the tokens after "#" (implicit flow); errors can also come after "?"
    const callbackUrl = new URL(result.url);
    const hashParams = new URLSearchParams(callbackUrl.hash.replace(/^#/, ''));
    const getParam = (name: string): string | null =>
      hashParams.get(name) ?? callbackUrl.searchParams.get(name);
    const accessToken = getParam('access_token');
    const refreshToken = getParam('refresh_token');

    if (!accessToken || !refreshToken) {
      const reason = getParam('error_description') ?? 'No session received from Google sign in.';
      logger.error('signInWithGoogle: no session in callback URL', { reason });
      return { data: null, error: new Error(reason) };
    }

    const { data: sessionData, error: sessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    if (sessionError) {
      logger.error('signInWithGoogle: setSession failed', sessionError);
      return { data: null, error: sessionError };
    }

    logger.info('signInWithGoogle: success', { userId: sessionData.user?.id });
    return { data: null, error: null };
  } catch (err) {
    const error = err instanceof Error ? err : new Error('Google sign in failed.');
    logger.error('signInWithGoogle failed', error);
    return { data: null, error };
  }
}

export async function getCurrentUserEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.email ?? null;
}

export async function isAppleSignInAvailable(): Promise<boolean> {
  if (Platform.OS !== 'ios') {
    return false;
  }
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch (err) {
    logger.error('isAppleSignInAvailable failed', err);
    return false;
  }
}

function isAppleCancel(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: unknown }).code === 'ERR_REQUEST_CANCELED'
  );
}

export async function signInWithApple(): Promise<AuthResult> {
  try {
    logger.info('signInWithApple called');

    // Apple puts the SHA-256 of this nonce in the identity token; Supabase checks it
    // against the raw nonce so a stolen token can't be replayed.
    const rawNonce = Crypto.randomUUID();
    const hashedNonce = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      rawNonce,
    );

    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });

    if (!credential.identityToken) {
      logger.error('signInWithApple: no identity token returned');
      return { data: null, error: new Error('Apple did not return an identity token.') };
    }

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'apple',
      token: credential.identityToken,
      nonce: rawNonce,
    });

    if (error) {
      logger.error('signInWithApple: signInWithIdToken failed', error);
      return { data: null, error };
    }

    // Apple only sends the name on the very first sign-in, so keep it on the auth user.
    const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
      .filter(Boolean)
      .join(' ');
    if (fullName) {
      const { error: updateError } = await supabase.auth.updateUser({
        data: { full_name: fullName },
      });
      if (updateError) {
        logger.error('signInWithApple: saving name failed', updateError);
      }
    }

    logger.info('signInWithApple: success', { userId: data.user?.id });
    return { data: null, error: null };
  } catch (err) {
    if (isAppleCancel(err)) {
      logger.info('signInWithApple: user cancelled');
      return { data: null, error: null };
    }
    const error = err instanceof Error ? err : new Error('Apple sign in failed.');
    logger.error('signInWithApple failed', error);
    return { data: null, error };
  }
}
