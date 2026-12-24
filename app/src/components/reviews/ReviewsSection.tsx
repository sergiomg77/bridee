import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import ReportReviewModal from './ReportReviewModal';
import ReviewFormModal from './ReviewFormModal';
import StarRating from './StarRating';
import { getReviews } from '../../services/review/reviewService';
import type { Review, ReviewTargetType } from '../../types/review';
import { useGuest } from '../../guest/GuestContext';
import { getDateLocale, t } from '../../i18n';
import logger from '../../lib/logger';
import { colors, fonts, radii } from '../../theme';

type Props = {
  targetType: ReviewTargetType;
  targetId: string;
  targetName: string;
};

// Reviews of a boutique or a dress, with the button to write one
export default function ReviewsSection({ targetType, targetId, targetName }: Props) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportSent, setReportSent] = useState(false);
  const { isGuest, promptSignUp } = useGuest();

  const load = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    const { data, error } = await getReviews(targetType, targetId);
    if (error || !data) {
      logger.error('ReviewsSection: getReviews failed', { targetType, targetId, error });
      setFailed(true);
    } else {
      setReviews(data);
    }
    setLoading(false);
  }, [targetType, targetId]);

  // Loads again after sign-up, so a returning member finds her own review marked
  useEffect(() => {
    load();
  }, [load, isGuest]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }

  if (failed) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyText}>{t('review.load_failed')}</Text>
        <TouchableOpacity onPress={load} activeOpacity={0.7}>
          <Text style={styles.retryText}>{t('common.try_again')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const mine = reviews.find((review) => review.is_mine) ?? null;
  const visible = reviews.filter((review) => !review.is_hidden);
  const average = visible.length > 0 ? visible.reduce((sum, r) => sum + r.rating, 0) / visible.length : null;

  function handleWrite() {
    if (isGuest) {
      promptSignUp('review');
      return;
    }
    setFormOpen(true);
  }

  function handleReport(reviewId: string) {
    if (isGuest) {
      promptSignUp('report');
      return;
    }
    setReportSent(false);
    setReportingId(reviewId);
  }

  // She no longer sees a review she reported
  function handleReported(reviewId: string) {
    setReviews((current) => current.filter((review) => review.id !== reviewId));
    setReportingId(null);
    setReportSent(true);
  }

  function handleSaved(saved: Review) {
    setReviews((current) => [saved, ...current.filter((review) => review.id !== saved.id)]);
    setFormOpen(false);
  }

  return (
    <View style={styles.section}>
      {average !== null ? (
        <View style={styles.summary}>
          <StarRating rating={average} size={16} />
          <Text style={styles.summaryText}>
            {average.toFixed(1)} ({visible.length})
          </Text>
        </View>
      ) : (
        <Text style={styles.emptyText}>{t('boutique.no_reviews')}</Text>
      )}

      <TouchableOpacity testID="write-review" style={styles.writeButton} onPress={handleWrite} activeOpacity={0.85}>
        <Ionicons name="create-outline" size={16} color={colors.accentPressed} />
        <Text style={styles.writeText}>{t(mine ? 'review.edit' : 'review.write')}</Text>
      </TouchableOpacity>

      {reportSent ? <Text style={styles.emptyText}>{t('review.report_sent')}</Text> : null}

      {reviews.map((review) => (
        <View key={review.id} style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.author} numberOfLines={1}>{review.author_name ?? t('review.member')}</Text>
            <Text style={styles.date}>{new Date(review.created_at).toLocaleDateString(getDateLocale())}</Text>
          </View>
          <StarRating rating={review.rating} />
          {review.review_text ? <Text style={styles.body}>{review.review_text}</Text> : null}
          {review.is_mine ? (
            <Text style={styles.mine}>{t(review.is_hidden ? 'review.yours_hidden' : 'review.yours')}</Text>
          ) : (
            <TouchableOpacity
              testID="report-review"
              accessibilityRole="button"
              style={styles.report}
              hitSlop={8}
              onPress={() => handleReport(review.id)}
              activeOpacity={0.7}
            >
              <Ionicons name="flag-outline" size={12} color={colors.textMuted} />
              <Text style={styles.reportText}>{t('review.report')}</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}

      {reportingId ? (
        <ReportReviewModal
          targetType={targetType}
          reviewId={reportingId}
          onClose={() => setReportingId(null)}
          onReported={handleReported}
        />
      ) : null}

      {formOpen ? (
        <ReviewFormModal
          targetType={targetType}
          targetId={targetId}
          targetName={targetName}
          existing={mine}
          onClose={() => setFormOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', padding: 24, gap: 10 },
  section: { gap: 12 },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  summaryText: { fontFamily: fonts.sans600, fontSize: 14, color: colors.text },
  emptyText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  retryText: { fontFamily: fonts.sans600, fontSize: 14, color: colors.accentPressed },
  writeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  writeText: { fontFamily: fonts.sans600, fontSize: 14, color: colors.accentPressed },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 16,
    gap: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  author: { flexShrink: 1, fontFamily: fonts.sans600, fontSize: 14, color: colors.text },
  date: { fontFamily: fonts.sans400, fontSize: 11, color: colors.textFaint },
  body: { fontFamily: fonts.sans400, fontSize: 14, color: colors.text, lineHeight: 22 },
  report: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 4 },
  reportText: { fontFamily: fonts.sans500, fontSize: 12, color: colors.textMuted },
  mine: { fontFamily: fonts.sans500, fontSize: 12, color: colors.accentPressed },
});
