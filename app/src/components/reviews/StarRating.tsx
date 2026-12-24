import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { colors } from '../../theme';
import { t } from '../../i18n';

type Props = {
  rating: number;
  size?: number;
  // When given, the stars can be tapped to choose a rating
  onChange?: (rating: number) => void;
};

const STARS = [1, 2, 3, 4, 5];

export default function StarRating({ rating, size = 12, onChange }: Props) {
  return (
    <View style={[styles.row, onChange && styles.rowInput]}>
      {STARS.map((star) => {
        const icon = (
          <Ionicons name={star <= Math.round(rating) ? 'star' : 'star-outline'} size={size} color={colors.warning} />
        );
        if (!onChange) return <View key={star}>{icon}</View>;
        return (
          <TouchableOpacity
            key={star}
            testID={`review-star-${star}`}
            accessibilityRole="button"
            accessibilityLabel={t('review.star_label').replace('{{count}}', String(star))}
            accessibilityState={{ selected: star === rating }}
            onPress={() => onChange(star)}
            activeOpacity={0.7}
          >
            {icon}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 2 },
  rowInput: { gap: 10, justifyContent: 'center' },
});
