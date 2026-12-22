import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import AuthScreen from '../../screens/auth/AuthScreen';
import { storeIntent, type GuestAction } from '../../guest/pendingIntent';
import type { SignUpReason } from '../../guest/GuestContext';
import { t } from '../../i18n';
import { colors, radii, useResponsive } from '../../theme';

type Props = {
  reason: SignUpReason;
  action: GuestAction | null;
  onClose: () => void;
};

// Web: sign-up form on top of the page the guest is browsing
export default function SignUpModal({ reason, action, onClose }: Props) {
  const { height } = useResponsive();

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.scrim} accessibilityLabel={t('common.close')} onPress={onClose} />
        <View testID="signup-modal" style={[styles.card, { height: Math.min(height - 32, 660) }]}>
          <AuthScreen
            initialMode="signup"
            message={t(`guest.reason_${reason}`)}
            onAttempt={() => storeIntent(action)}
            onDismiss={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.scrim,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: radii.hero,
    overflow: 'hidden',
    backgroundColor: colors.canvas,
  },
});
