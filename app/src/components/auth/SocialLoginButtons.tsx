import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { t } from '../../i18n';
import { colors, fonts, radii } from '../../theme';

interface SocialLoginButtonsProps {
  loading: boolean;
  onGooglePress: () => void;
  onApplePress: () => void;
  showApple: boolean;
}

export default function SocialLoginButtons({
  loading,
  onGooglePress,
  onApplePress,
  showApple,
}: SocialLoginButtonsProps) {
  return (
    <View>
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>{t('auth.or')}</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity
        style={[styles.socialButton, loading && styles.disabled]}
        onPress={onGooglePress}
        disabled={loading}
        activeOpacity={0.8}
      >
        <Text style={styles.socialButtonText}>{t('auth.continue_google')}</Text>
      </TouchableOpacity>

      {showApple ? (
        <View style={loading && styles.disabled} pointerEvents={loading ? 'none' : 'auto'}>
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={12}
            style={styles.appleButton}
            onPress={onApplePress}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.surfaceMuted,
  },
  dividerText: {
    color: colors.textMuted,
    paddingHorizontal: 12,
    fontFamily: fonts.sans400,
    fontSize: 14,
  },
  socialButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  socialButtonText: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.sans500,
  },
  appleButton: {
    height: 52,
    width: '100%',
    marginBottom: 12,
  },
  disabled: {
    opacity: 0.6,
  },
});
