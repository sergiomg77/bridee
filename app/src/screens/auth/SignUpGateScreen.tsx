import React from 'react';
import { useNavigation } from '@react-navigation/native';

import AuthScreen from './AuthScreen';
import { storeIntent } from '../../guest/pendingIntent';
import type { SignUpReason } from '../../guest/GuestContext';
import { navigationRef } from '../../navigation/navigationRef';
import { t } from '../../i18n';

type Props = { reason: SignUpReason };

// Web: shown to guests in place of a screen that needs an account
export default function SignUpGateScreen({ reason }: Props) {
  const navigation = useNavigation();

  function handleDismiss() {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else if (navigationRef.isReady()) {
      navigationRef.navigate('MainTabs', { screen: 'Explore', params: { screen: 'ExploreScreen' } });
    }
  }

  return (
    <AuthScreen
      initialMode="signup"
      message={t(`guest.reason_${reason}`)}
      onAttempt={() => storeIntent(null)}
      onDismiss={handleDismiss}
    />
  );
}
