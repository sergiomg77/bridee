import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import StarRating from './StarRating';
import { OWN_REVIEW_ERROR, REVIEW_MAX_LENGTH, submitReview } from '../../services/review/reviewService';
import { getPublicName, updateProfile } from '../../services/profile/profileService';
import type { Review, ReviewTargetType } from '../../types/review';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import { colors, fonts, radii } from '../../theme';

const NAME_MAX_LENGTH = 60;

type Props = {
  targetType: ReviewTargetType;
  targetId: string;
  targetName: string;
  // The review being edited, or null for a new one
  existing: Review | null;
  onClose: () => void;
  onSaved: (review: Review) => void;
};

export default function ReviewFormModal({ targetType, targetId, targetName, existing, onClose, onSaved }: Props) {
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [text, setText] = useState(existing?.review_text ?? '');
  const [name, setName] = useState('');
  // Asked only when the profile has no name yet; null while we find out
  const [askName, setAskName] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    getPublicName().then(({ data, error }) => {
      if (!current) return;
      if (error) logger.error('ReviewFormModal: getPublicName failed', { error });
      setName(data?.name ?? '');
      setAskName(!data?.inProfile);
    });
    return () => {
      current = false;
    };
  }, []);

  async function handleSubmit() {
    if (saving || askName === null) return;
    if (rating === 0) {
      setErrorMessage(t('review.pick_rating'));
      return;
    }
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage(t('review.name_required'));
      return;
    }
    setSaving(true);
    setErrorMessage(null);
    if (askName) {
      const { error: nameError } = await updateProfile({ full_name: trimmedName });
      if (nameError) {
        logger.error('ReviewFormModal: saving the name failed', { error: nameError });
        setSaving(false);
        setErrorMessage(t('review.failed'));
        return;
      }
    }
    const { data, error } = await submitReview(targetType, targetId, rating, text.trim());
    setSaving(false);
    if (error || !data) {
      logger.error('ReviewFormModal: submitReview failed', { targetType, targetId, error });
      setErrorMessage(t(error === OWN_REVIEW_ERROR ? 'review.own_boutique' : 'review.failed'));
      return;
    }
    onSaved(data);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.scrim} accessibilityLabel={t('common.close')} onPress={onClose} />
        <View testID="review-form" style={styles.card}>
          <Text style={styles.title}>{t(existing ? 'review.edit' : 'review.write')}</Text>
          <Text style={styles.subtitle} numberOfLines={2}>{targetName}</Text>

          <StarRating
            rating={rating}
            size={34}
            onChange={(value) => {
              setRating(value);
              setErrorMessage(null);
            }}
          />

          <TextInput
            testID="review-text"
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={t(`review.placeholder_${targetType}`)}
            placeholderTextColor={colors.textFaint}
            maxLength={REVIEW_MAX_LENGTH}
            multiline
            textAlignVertical="top"
          />

          {askName ? (
            <View style={styles.nameField}>
              <TextInput
                testID="review-name"
                style={[styles.input, styles.nameInput]}
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  setErrorMessage(null);
                }}
                placeholder={t('review.name_placeholder')}
                placeholderTextColor={colors.textFaint}
                maxLength={NAME_MAX_LENGTH}
                autoComplete="name"
              />
              <Text style={styles.nameNote}>{t('review.name_note')}</Text>
            </View>
          ) : null}
          {askName === false ? <Text style={styles.nameNote}>{t('review.posting_as').replace('{{name}}', () => name)}</Text> : null}

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelButton} onPress={onClose} disabled={saving} activeOpacity={0.85}>
              <Text style={styles.cancelText}>{t('common.cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              testID="review-submit"
              style={styles.submitButton}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.onAccent} />
              ) : (
                <Text style={styles.submitText}>{t('review.submit')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  scrim: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.scrim },
  card: {
    width: '100%',
    maxWidth: 440,
    borderRadius: radii.hero,
    backgroundColor: colors.canvas,
    padding: 24,
    gap: 16,
  },
  title: { fontFamily: fonts.serif600, fontSize: 22, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.sans400,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: -10,
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
    padding: 14,
    fontFamily: fonts.sans400,
    // Below 16 px, iPhone browsers zoom the page when the field is tapped
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  nameField: { gap: 6 },
  nameInput: { minHeight: 0 },
  nameNote: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  error: { fontFamily: fonts.sans400, fontSize: 13, color: colors.error, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  cancelButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    minHeight: 48,
  },
  cancelText: { fontFamily: fonts.sans600, fontSize: 14, color: colors.accentPressed },
  submitButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    minHeight: 48,
  },
  submitText: { fontFamily: fonts.sans700, fontSize: 14, color: colors.onAccent },
});
