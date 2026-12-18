import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import type { SavedDressRecord } from '../../types/dress';
import { getStorageUrl } from '../../utils/image';
import { colors, fonts, radii } from '../../theme';

interface SavedDressCardProps {
  dress: SavedDressRecord;
  onPress: () => void;
  selected?: boolean;
  selectMode?: boolean;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

export default function SavedDressCard({ dress, onPress, selected = false, selectMode = false }: SavedDressCardProps) {
  const photos = dress.boutique_dresses?.dresses?.dress_photos;
  const coverPath =
    photos?.find((p) => p.sort_order === 0)?.path ??
    photos?.[0]?.path ??
    null;
  const imageUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;

  return (
    <TouchableOpacity testID="saved-dress-card" style={[styles.card, selected && styles.cardSelected]} onPress={onPress} activeOpacity={0.85}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.imagePlaceholder} />
      )}

      {selectMode && (
        <View style={[styles.checkCircle, selected && styles.checkCircleSelected]}>
          {selected && <Ionicons name="checkmark" size={14} color={colors.white} />}
        </View>
      )}

      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{dress.boutique_dresses?.dresses?.title}</Text>
        {dress.boutique_dresses?.boutiques?.name ? (
          <Text style={styles.boutique} numberOfLines={1}>{dress.boutique_dresses.boutiques.name}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  cardSelected: {
    borderWidth: 2,
    borderColor: colors.accent,
  },
  image: {
    width: '100%',
    height: CARD_WIDTH * 1.3,
  },
  imagePlaceholder: {
    width: '100%',
    height: CARD_WIDTH * 1.3,
    backgroundColor: colors.surfaceMuted,
  },
  checkCircle: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: radii.pill,
    borderWidth: 2,
    borderColor: colors.white,
    backgroundColor: 'rgba(58,46,43,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  info: {
    padding: 10,
  },
  title: {
    fontSize: 14,
    fontFamily: fonts.sans600,
    color: colors.text,
    marginBottom: 3,
  },
  boutique: {
    fontFamily: fonts.sans400,
    fontSize: 12,
    color: colors.textMuted,
  },
});
