import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { reportReview } from '../../services/review/reviewService';
import { REPORT_REASONS, type ReportReason, type ReviewTargetType } from '../../types/review';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import { colors, fonts, radii } from '../../theme';

type Props = {
  targetType: ReviewTargetType;
  reviewId: string;
  onClose: () => void;
  onReported: (reviewId: string) => void;
};

// Asks why a review is being reported; choosing a reason sends the report
export default function ReportReviewModal({ targetType, reviewId, onClose, onReported }: Props) {
  const [sending, setSending] = useState<ReportReason | null>(null);
  const [failed, setFailed] = useState(false);

  async function handleReason(reason: ReportReason) {
    if (sending) return;
    setSending(reason);
    setFailed(false);
    const { error } = await reportReview(targetType, reviewId, reason);
    setSending(null);
    if (error) {
      logger.error('ReportReviewModal: reportReview failed', { targetType, reviewId, error });
      setFailed(true);
      return;
    }
    onReported(reviewId);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.scrim} accessibilityLabel={t('common.close')} onPress={onClose} />
        <View testID="report-form" style={styles.card}>
          <Text style={styles.title}>{t('review.report_title')}</Text>
          <Text style={styles.subtitle}>{t('review.report_subtitle')}</Text>

          {REPORT_REASONS.map((reason) => (
            <TouchableOpacity
              key={reason}
              testID={`report-${reason}`}
              accessibilityRole="button"
              style={styles.reason}
              onPress={() => handleReason(reason)}
              disabled={sending !== null}
              activeOpacity={0.7}
            >
              <Text style={styles.reasonText}>{t(`review.report_${reason}`)}</Text>
              {sending === reason ? <ActivityIndicator size="small" color={colors.accent} /> : null}
            </TouchableOpacity>
          ))}

          {failed ? <Text style={styles.error}>{t('review.report_failed')}</Text> : null}

          <TouchableOpacity style={styles.cancel} onPress={onClose} activeOpacity={0.7}>
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </TouchableOpacity>
        </View>
      </View>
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
    gap: 10,
  },
  title: { fontFamily: fonts.serif600, fontSize: 22, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontFamily: fonts.sans400,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 6,
  },
  reason: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    backgroundColor: colors.surface,
  },
  reasonText: { fontFamily: fonts.sans500, fontSize: 14, color: colors.text },
  error: { fontFamily: fonts.sans400, fontSize: 13, color: colors.error, textAlign: 'center' },
  cancel: { alignItems: 'center', paddingVertical: 10 },
  cancelText: { fontFamily: fonts.sans600, fontSize: 14, color: colors.accentPressed },
});
