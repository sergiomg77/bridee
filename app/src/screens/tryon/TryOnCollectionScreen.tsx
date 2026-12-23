import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../../components/shared/ScreenHeader';
import { getTryOnJobs, deleteTryOnJob } from '../../services/tryon/tryonService';
import { getTryOnResultUrl } from '../../lib/supabase';
import { getDateLocale, t } from '../../i18n';
import logger from '../../lib/logger';
import type { TryOnJob } from '../../types/tryon';
import type { SavedStackParamList } from '../../types/navigation';
import { colors, fonts, radii, useResponsive, gridLayout } from '../../theme';

type Props = StackScreenProps<SavedStackParamList, 'TryOnCollectionScreen'>;


type JobWithUrl = TryOnJob & { resultUrl?: string };

export default function TryOnCollectionScreen({ navigation }: Props) {
  const { isTablet, wideMaxWidth } = useResponsive();
  // Two columns on phones; more on wide web screens
  const grid = gridLayout(wideMaxWidth, { minCard: 190, maxColumns: isTablet ? 6 : 2 });
  const imageSize = { width: grid.cardWidth, height: grid.cardWidth * 1.3 };
  const [jobs, setJobs] = useState<JobWithUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load() {
    setLoading(true);
    setErrorMessage(null);
    const { data, error } = await getTryOnJobs();
    if (error) {
      logger.error('TryOnCollectionScreen: getTryOnJobs failed', { error });
      setErrorMessage(error);
      setLoading(false);
      return;
    }

    const jobList = data ?? [];
    const withUrls = await Promise.all(
      jobList.map(async (job) => {
        if (job.status === 'completed' && job.result_path) {
          const url = await getTryOnResultUrl(job.result_path);
          return { ...job, resultUrl: url ?? undefined };
        }
        return { ...job };
      })
    );

    setJobs(withUrls);
    setLoading(false);
  }

  function handleJobPress(job: JobWithUrl) {
    navigation.navigate('TryOnResultScreen', {
      jobId: job.id,
      boutiqueDressId: job.boutique_dress_id,
    });
  }

  function handleDelete(job: JobWithUrl) {
    Alert.alert(
      t('tryon.delete_confirm_title'),
      t('tryon.delete_confirm_message'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('tryon.delete'),
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteTryOnJob(job.id);
            if (error) {
              logger.error('TryOnCollectionScreen: deleteTryOnJob failed', { error });
            } else {
              setJobs((prev) => prev.filter((j) => j.id !== job.id));
            }
          },
        },
      ]
    );
  }

  function statusLabel(status: TryOnJob['status']): string {
    switch (status) {
      case 'pending': return t('tryon.job_pending');
      case 'processing': return t('tryon.job_processing');
      case 'completed': return t('tryon.job_completed');
      case 'failed': return t('tryon.job_failed');
    }
  }

  function statusColor(status: TryOnJob['status']): string {
    switch (status) {
      case 'pending': return colors.warning;
      case 'processing': return colors.info;
      case 'completed': return colors.success;
      case 'failed': return colors.error;
    }
  }

  function renderItem({ item }: { item: JobWithUrl }) {
    return (
      <TouchableOpacity
        style={[styles.card, { width: grid.cardWidth }]}
        onPress={() => handleJobPress(item)}
        activeOpacity={0.85}
        onLongPress={() => handleDelete(item)}
      >
        {item.resultUrl ? (
          <Image source={{ uri: item.resultUrl }} style={imageSize} resizeMode="cover" />
        ) : (
          <View style={[styles.cardPlaceholder, imageSize]}>
            {item.status === 'pending' || item.status === 'processing' ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <Ionicons name="image-outline" size={32} color={colors.textFaint} />
            )}
          </View>
        )}
        <View style={styles.cardFooter}>
          <Text style={[styles.statusLabel, { color: statusColor(item.status) }]}>
            {statusLabel(item.status)}
          </Text>
          <Text style={styles.dateText}>
            {new Date(item.created_at).toLocaleDateString(getDateLocale())}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={[styles.container, isTablet && { maxWidth: wideMaxWidth }]}>
      <ScreenHeader title={t('tryon.collection_title')} />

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
      ) : jobs.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="sparkles-outline" size={48} color={colors.textFaint} />
          <Text style={styles.emptyTitle}>{t('tryon.collection_empty_title')}</Text>
          <Text style={styles.emptySubtitle}>{t('tryon.collection_empty_subtitle')}</Text>
        </View>
      ) : (
        <FlatList
          data={jobs}
          key={`grid-${grid.columns}`}
          keyExtractor={(item) => item.id}
          numColumns={grid.columns}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
        />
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
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center', marginBottom: 16 },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
  },
  retryText: { color: colors.white, fontFamily: fonts.sans600, fontSize: 14 },
  emptyTitle: {
    fontSize: 20,
    fontFamily: fonts.serif600,
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, textAlign: 'center' },

  grid: { padding: 16 },
  row: { gap: 16, marginBottom: 16 },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  cardPlaceholder: {
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooter: {
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: { fontSize: 12, fontFamily: fonts.sans600 },
  dateText: { fontFamily: fonts.sans400, fontSize: 11, color: colors.textFaint },
});
