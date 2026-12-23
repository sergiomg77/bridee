import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { getDressDetail } from '../../services/dress/dressService';
import { getStorageUrl } from '../../utils/image';
import { formatPrice } from '../../utils/currency';
import { t, tDress } from '../../i18n';
import logger from '../../lib/logger';
import type { BoutiqueDress } from '../../types/dress';
import type { SavedStackParamList } from '../../types/navigation';
import { colors, fonts, radii, useResponsive } from '../../theme';

type Props = StackScreenProps<SavedStackParamList, 'CompareScreen'>;

// Widest the comparison table gets on web
const WEB_MAX_W = 900;

export default function CompareScreen({ route, navigation }: Props) {
  const { boutiqueDressIds } = route.params;

  const [dresses, setDresses] = useState<(BoutiqueDress | null)[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isTablet, wideMaxWidth, phoneMaxWidth } = useResponsive();
  const MAX_W = isTablet ? Math.min(wideMaxWidth, WEB_MAX_W) : phoneMaxWidth;

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const results = await Promise.all(boutiqueDressIds.map((id) => getDressDetail(id)));
      const hasError = results.some((r) => r.error);
      if (hasError) {
        const firstError = results.find((r) => r.error)?.error;
        logger.error('CompareScreen: getDressDetail failed', { error: firstError });
        setErrorMessage(firstError ?? t('common.error'));
      } else {
        setDresses(results.map((r) => r.data));
      }
    } catch (err) {
      logger.error('CompareScreen: unexpected error', err);
      setErrorMessage(t('common.error'));
    }
    setLoading(false);
  }

  const loaded = dresses.filter((d): d is BoutiqueDress => d !== null);
  const colW = loaded.length > 0 ? (MAX_W - 100) / loaded.length : 1;

  function noData() {
    return <Text style={styles.cellText}>{t('compare.no_data')}</Text>;
  }

  function renderHeaderRow() {
    return (
      <View style={styles.row}>
        <View style={styles.labelCell} />
        {loaded.map((dress) => {
          const coverPath = dress.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
          const imgUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;
          return (
            <View key={dress.id} style={[styles.headerCell, { width: colW }]}>
              {imgUri ? (
                <Image source={{ uri: imgUri }} style={[styles.headerImage, { width: colW - 8, height: (colW - 8) * 1.3 }]} resizeMode="cover" />
              ) : (
                <View style={[styles.headerImagePlaceholder, { width: colW - 8, height: (colW - 8) * 1.3 }]} />
              )}
              <Text style={styles.headerTitle} numberOfLines={2}>{dress.dresses?.title}</Text>
            </View>
          );
        })}
      </View>
    );
  }

  function renderRow(labelKey: string, getValue: (d: BoutiqueDress) => string | null) {
    return (
      <View style={[styles.row, styles.dataRow]}>
        <View style={styles.labelCell}>
          <Text style={styles.labelText}>{t(labelKey)}</Text>
        </View>
        {loaded.map((dress) => {
          const val = getValue(dress);
          return (
            <View key={dress.id} style={[styles.dataCell, { width: colW }]}>
              {val ? <Text style={styles.cellText}>{val}</Text> : noData()}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, isTablet && { maxWidth: MAX_W }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('compare.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={load}>
            <Text style={styles.retryText}>{t('common.try_again')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {renderHeaderRow()}
          {renderRow('compare.price', (d) => {
            if (d.price_sale !== null) return formatPrice(d.price_sale, d.price_currency);
            if (d.price_range_min !== null && d.price_range_max !== null) {
              return `${formatPrice(d.price_range_min, d.price_currency)} – ${formatPrice(d.price_range_max, d.price_currency)}`;
            }
            return null;
          })}
          {renderRow('compare.boutique', (d) => `${d.boutiques?.name ?? ''}${d.boutiques?.city ? ` · ${d.boutiques.city}` : ''}`)}
          {renderRow('compare.color', (d) => d.dresses?.color_name ? tDress(d.dresses.color_name) : null)}
          {renderRow('compare.size', (d) =>
            d.available_sizes && d.available_sizes.length > 0 ? d.available_sizes.join(', ') : null
          )}
          {renderRow('compare.style', (d) =>
            d.dresses?.style_tags && d.dresses.style_tags.length > 0 ? d.dresses.style_tags.map(tDress).join(', ') : null
          )}
          {renderRow('dress_detail.silhouette', (d) => d.dresses?.silhouette ? tDress(d.dresses.silhouette) : null)}
          {renderRow('dress_detail.neckline', (d) => d.dresses?.neckline ? tDress(d.dresses.neckline) : null)}
          {renderRow('dress_detail.fabric', (d) =>
            d.dresses?.fabric && d.dresses.fabric.length > 0 ? d.dresses.fabric.map(tDress).join(', ') : null
          )}
          {renderRow('dress_detail.condition', (d) => d.dresses?.condition ? tDress(d.dresses.condition) : null)}

          {/* View dress buttons */}
          <View style={[styles.row, styles.dataRow]}>
            <View style={styles.labelCell} />
            {loaded.map((dress) => (
              <View key={dress.id} style={[styles.dataCell, { width: colW }]}>
                <TouchableOpacity
                  style={styles.viewButton}
                  onPress={() => navigation.navigate('DressDetailScreen', { boutiqueDressId: dress.id })}
                  activeOpacity={0.85}
                >
                  <Text style={styles.viewButtonText}>{t('tryon.view_dress')}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>
      )}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.canvas,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: fonts.sans600, color: colors.text },
  headerSpacer: { width: 40 },

  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center', marginBottom: 16 },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
  },
  retryText: { color: colors.white, fontFamily: fonts.sans600, fontSize: 14 },

  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  dataRow: { backgroundColor: colors.surface },

  labelCell: {
    width: 92,
    paddingVertical: 14,
    paddingHorizontal: 12,
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  labelText: {
    fontSize: 11,
    fontFamily: fonts.sans700,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  headerCell: { paddingVertical: 16, paddingHorizontal: 4, alignItems: 'center', gap: 8 },
  headerImage: { borderRadius: radii.thumb },
  headerImagePlaceholder: { borderRadius: radii.thumb, backgroundColor: colors.surfaceMuted },

  dataCell: { paddingVertical: 14, paddingHorizontal: 8, justifyContent: 'center' },
  cellText: { fontFamily: fonts.sans400, fontSize: 13, color: colors.text },

  viewButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  viewButtonText: { fontSize: 12, fontFamily: fonts.sans700, color: colors.white },
});
