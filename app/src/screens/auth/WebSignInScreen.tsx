import React from 'react';
import type { StackScreenProps } from '@react-navigation/stack';

import AuthScreen from './AuthScreen';
import { clearIntent } from '../../guest/pendingIntent';
import type { RootStackParamList } from '../../types/navigation';

type Props = StackScreenProps<RootStackParamList, 'SignIn'>;

// Web: the /sign-in page guests open themselves, so there is no earlier action to return to
export default function WebSignInScreen({ navigation, route }: Props) {
  function handleDismiss() {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.replace('Landing');
  }

  return (
    <AuthScreen
      initialMode={route.params?.mode === 'signup' ? 'signup' : 'signin'}
      onAttempt={clearIntent}
      onDismiss={handleDismiss}
    />
  );
}
