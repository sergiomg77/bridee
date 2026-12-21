import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../../components/shared/ScreenHeader';
import SavedDressCard from '../../components/saved/SavedDressCard';
import { getSavedDresses } from '../../services/swipe/swipeService';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { SavedDressRecord } from '../../types/dress';
import type { SavedStackParamList } from '../../types/navigation';
import { colors, fonts, radii, useResponsive, gridLayout } from '../../theme';

type Props = StackScreenProps<SavedStackParamList, 'SavedScreen'>;

export default function SavedScreen({ navigation }: Props) {
  const [dresses, setDresses] = useState<SavedDressRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const { isTablet, wideMaxWidth } = useResponsive();
  // Two columns on phones; more on wide web screens
  const grid = gridLayout(wideMaxWidth, { minCard: 190, maxColumns: isTablet ? 6 : 2 });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    setLoading(true);
    setSelectMode(false);
    setSelectedIds(new Set());
    const { data, error } = await getSavedDresses();
    if (error) {
      logger.error('SavedScreen: getSavedDresses failed', { error });
      setErrorMessage(error);
    } else {
      setDresses(data ?? []);
      setErrorMessage(null);
    }
    setLoading(false);
  }

  function toggleSelectMode() {
    setSelectMode((prev) => !prev);
    setSelectedIds(new Set());
  }

  function handleCardPress(dress: SavedDressRecord) {
    if (selectMode) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(dress.boutique_dress_id)) {
          next.delete(dress.boutique_dress_id);
        } else if (next.size < 3) {
          next.add(dress.boutique_dress_id);
        }
        return next;
      });
    } else {
      navigation.navigate('DressDetailScreen', { boutiqueDressId: dress.boutique_dress_id });
    }
  }

  function handleCompare() {
    const ids = Array.from(selectedIds);
    if (ids.length < 1) return;
    navigation.navigate('CompareScreen', { boutiqueDressIds: ids });
  }

  const selectedCount = selectedIds.size;

  return (
    <SafeAreaView style={[styles.container, isTablet && { maxWidth: wideMaxWidth }]}>
      <ScreenHeader
        title={t('saved.title')}
        showFilter={!selectMode}
        onFilterPress={toggleSelectMode}
      />

      {/* My Try-Ons entry */}
      {!selectMode && (
        <TouchableOpacity
          style={styles.tryOnBar}
          onPress={() => navigation.navigate('TryOnCollectionScreen')}
          activeOpacity={0.85}
        >
          <Ionicons name="sparkles-outline" size={16} color={colors.accent} />
          <Text style={styles.tryOnBarText}>{t('saved.my_tryons')}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.accent} />
        </TouchableOpacity>
      )}

      {selectMode && (
        <View style={styles.selectBar}>
          <Text style={styles.selectHint}>{t('saved.compare_hint')}</Text>
          <TouchableOpacity onPress={toggleSelectMode}>
            <Text style={styles.doneText}>{t('common.done')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : dresses.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="heart-outline" size={48} color={colors.textFaint} />
          <Text style={styles.emptyTitle}>{t('saved.empty_title')}</Text>
          <Text style={styles.emptySubtitle}>{t('saved.empty_subtitle')}</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={dresses}
            key={`grid-${grid.columns}`}
            keyExtractor={(item) => item.id}
            numColumns={grid.columns}
            contentContainerStyle={styles.grid}
            columnWrapperStyle={styles.row}
            renderItem={({ item }) => (
              <SavedDressCard
                dress={item}
                onPress={() => handleCardPress(item)}
                selected={selectedIds.has(item.boutique_dress_id)}
                selectMode={selectMode}
                width={grid.cardWidth}
              />
            )}
          />

          {selectMode && selectedCount >= 1 && (
            <View style={styles.compareBar}>
              <TouchableOpacity style={styles.compareButton} onPress={handleCompare} activeOpacity={0.85}>
                <Text style={styles.compareButtonText}>
                  {t('saved.compare')} ({selectedCount})
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </>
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
  selectBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.accentSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.accentSoft,
  },
  selectHint: {
    fontFamily: fonts.sans400,
    fontSize: 13,
    color: colors.accent,
  },
  doneText: {
    fontSize: 14,
    fontFamily: fonts.sans600,
    color: colors.accent,
  },
  grid: {
    padding: 16,
  },
  row: {
    gap: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  errorText: {
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.error,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: fonts.serif600,
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
  compareBar: {
    padding: 16,
    paddingBottom: 24,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  compareButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: 'center',
  },
  compareButtonText: {
    fontSize: 16,
    fontFamily: fonts.sans700,
    color: colors.white,
    letterSpacing: 0.3,
  },
  tryOnBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.accentSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.accentSoft,
  },
  tryOnBarText: {
    flex: 1,
    fontSize: 14,
    fontFamily: fonts.sans600,
    color: colors.accent,
  },
});
