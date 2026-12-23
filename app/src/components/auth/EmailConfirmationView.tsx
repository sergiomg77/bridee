import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { t } from '../../i18n';
import { colors, fonts, radii } from '../../theme';

interface EmailConfirmationViewProps {
  onBackToSignIn: () => void;
}

export default function EmailConfirmationView({ onBackToSignIn }: EmailConfirmationViewProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>✉️</Text>
      <Text style={styles.title}>{t('auth.email_sent')}</Text>
      <Text style={styles.message}>
        {t('auth.confirm_body')}
      </Text>
      <TouchableOpacity style={styles.button} onPress={onBackToSignIn} activeOpacity={0.85}>
        <Text style={styles.buttonText}>{t('auth.back_to_sign_in')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 16,
  },
  icon: {
    fontFamily: fonts.serif600,
    fontSize: 48,
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontFamily: fonts.serif700,
    color: colors.text,
    marginBottom: 12,
  },
  message: {
    fontFamily: fonts.sans400,
    fontSize: 16,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 40,
  },
  button: {
    width: '100%',
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    padding: 16,
    alignItems: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: 16,
    fontFamily: fonts.sans600,
  },
});
