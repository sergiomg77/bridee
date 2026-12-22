import React from 'react';
import { Platform } from 'react-native';

import SignUpGateScreen from '../screens/auth/SignUpGateScreen';
import { useGuest, type SignUpReason } from './GuestContext';

// Wraps a screen that needs an account. Web guests see a sign-up page in its place, and the real
// screen as soon as they have signed in. Native gets the screen itself, untouched.
export function membersOnly<P extends object>(
  Screen: React.ComponentType<P>,
  reason: SignUpReason,
): React.ComponentType<P> {
  if (Platform.OS !== 'web') return Screen;

  return function MembersOnlyScreen(props: P) {
    const { isGuest } = useGuest();
    return isGuest ? <SignUpGateScreen reason={reason} /> : <Screen {...props} />;
  };
}
