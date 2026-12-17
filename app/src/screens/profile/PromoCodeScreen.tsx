import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { redeemPromo } from '../../services/profile/profileService';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { ProfileStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<ProfileStackParamList, 'PromoCodeScreen'>;

export default function PromoCodeScreen({ navigation }: Props) {
  const [code, setCode] = useState('');
  const [applying, setApplying] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleApply() {
    const trimmed = code.trim();
    if (!trimmed || applying) return;

    setApplying(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const { error } = await redeemPromo(trimmed);

    if (error) {
      logger.error('PromoCodeScreen: redeemPromo failed', { error });
      setErrorMessage(t('promo_code.error_body'));
    } else {
      setSuccessMessage(t('promo_code.success_body'));
      setCode('');
    }

    setApplying(false);
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('promo_code.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.content}>
          <View style={styles.iconRow}>
            <Ionicons name="pricetag-outline" size={56} color={colors.accent} />
          </View>

          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={code}
              onChangeText={text => {
                setCode(text.toUpperCase());
                setSuccessMessage(null);
                setErrorMessage(null);
              }}
              placeholder={t('promo_code.placeholder')}
              placeholderTextColor={colors.textFaint}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={handleApply}
            />
            <TouchableOpacity
              style={[styles.applyButton, (!code.trim() || applying) && styles.applyDisabled]}
              onPress={handleApply}
              disabled={!code.trim() || applying}
              activeOpacity={0.85}
            >
              {applying ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.applyText}>{t('promo_code.apply')}</Text>
              )}
            </TouchableOpacity>
          </View>

          {successMessage ? (
            <View style={styles.feedbackRow}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text style={styles.successText}>{successMessage}</Text>
            </View>
          ) : null}

          {errorMessage ? (
            <View style={styles.feedbackRow}>
              <Ionicons name="close-circle" size={20} color={colors.accent} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas,
    maxWidth: 430,
    alignSelf: 'center',
    width: '100%',
  },
  flex: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.canvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: fonts.sans600, color: colors.text },
  headerSpacer: { width: 40 },

  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    alignItems: 'center',
  },
  iconRow: { marginBottom: 32 },

  inputRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: fonts.sans600,
    color: colors.text,
    letterSpacing: 2,
  },
  applyButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 80,
  },
  applyDisabled: { opacity: 0.4 },
  applyText: { color: colors.white, fontFamily: fonts.sans700, fontSize: 15 },

  feedbackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    alignSelf: 'flex-start',
  },
  successText: { fontSize: 14, color: colors.success, fontFamily: fonts.sans500 },
  errorText: { fontSize: 14, color: colors.error, fontFamily: fonts.sans500 },
});
