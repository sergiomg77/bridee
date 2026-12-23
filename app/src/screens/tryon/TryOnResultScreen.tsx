import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as MediaLibrary from 'expo-media-library';

import { getTryOnJob } from '../../services/tryon/tryonService';
import { getTryOnResultUrl } from '../../lib/supabase';
import { getDateLocale, t } from '../../i18n';
import logger from '../../lib/logger';
import type { TryOnJob } from '../../types/tryon';
import { colors, fonts, radii } from '../../theme';

type Props = {
  navigation: {
    goBack(): void;
    navigate(screen: 'DressDetailScreen', params: { boutiqueDressId: string }): void;
  };
  route: { params: { jobId: string; boutiqueDressId: string } };
};

const POLL_INTERVAL_MS = 5000;

export default function TryOnResultScreen({ route, navigation }: Props) {
  const { jobId, boutiqueDressId } = route.params;

  const [job, setJob] = useState<TryOnJob | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    loadJob();
    return () => stopPolling();
  }, []);

  async function loadJob() {
    setLoading(true);
    const { data, error } = await getTryOnJob(jobId);
    if (error || !data) {
      logger.error('TryOnResultScreen: getTryOnJob failed', { error });
      setErrorMessage(error ?? t('common.error'));
      setLoading(false);
      return;
    }

    setJob(data);

    if (data.status === 'completed' && data.result_path) {
      const url = await getTryOnResultUrl(data.result_path);
      setResultUrl(url ?? null);
      stopPolling();
    } else if (data.status === 'pending' || data.status === 'processing') {
      startPolling();
    } else if (data.status === 'failed') {
      stopPolling();
    }

    setLoading(false);
  }

  function startPolling() {
    if (pollRef.current) return;
    pollRef.current = setInterval(async () => {
      const { data, error } = await getTryOnJob(jobId);
      if (error || !data) return;

      setJob(data);

      if (data.status === 'completed' && data.result_path) {
        const url = await getTryOnResultUrl(data.result_path);
        setResultUrl(url ?? null);
        stopPolling();
      } else if (data.status === 'failed') {
        stopPolling();
      }
    }, POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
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

  async function handleDownload() {
    if (!resultUrl) return;

    if (Platform.OS === 'web') {
      try {
        const response = await fetch(resultUrl);
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = 'bridee-tryon-result.jpg';
        anchor.click();
        URL.revokeObjectURL(objectUrl);
      } catch (err) {
        logger.error('TryOnResultScreen: web download failed', { err });
        Alert.alert(t('tryon.download_failed'), t('tryon.download_failed_body'));
      }
      return;
    }

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(t('common.permission_needed'), t('tryon.save_access'));
        return;
      }
      const dest = `${FileSystem.cacheDirectory ?? ''}tryon-result.jpg`;
      const { uri } = await FileSystem.downloadAsync(resultUrl, dest);
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert(t('tryon.download_done'), t('tryon.download_done_body'));
    } catch (err) {
      logger.error('TryOnResultScreen: native download failed', { err });
      Alert.alert(t('tryon.download_failed'), t('tryon.download_failed_body'));
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('tryon.result_title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadJob}>
            <Text style={styles.retryText}>{t('common.try_again')}</Text>
          </TouchableOpacity>
        </View>
      ) : job ? (
        <View style={styles.body}>
          {/* Result image */}
          {job.status === 'completed' && resultUrl ? (
            <Image
              source={{ uri: resultUrl }}
              style={styles.resultImage}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.resultPlaceholder}>
              {job.status === 'pending' || job.status === 'processing' ? (
                <>
                  <ActivityIndicator color={colors.accent} size="large" />
                  <Text style={styles.processingText}>{statusLabel(job.status)}</Text>
                  <Text style={styles.processingSubtext}>{t('tryon.auto_refresh')}</Text>
                </>
              ) : (
                <>
                  <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
                  <Text style={styles.failedText}>{statusLabel(job.status)}</Text>
                </>
              )}
            </View>
          )}

          {/* Status badge */}
          <View style={styles.statusRow}>
            <View style={[styles.statusBadge, { backgroundColor: `${statusColor(job.status)}20` }]}>
              <Text style={[styles.statusText, { color: statusColor(job.status) }]}>
                {statusLabel(job.status)}
              </Text>
            </View>
            <Text style={styles.dateText}>
              {new Date(job.created_at).toLocaleDateString(getDateLocale())}
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            {job.status === 'completed' && (
              <TouchableOpacity
                style={styles.downloadButton}
                onPress={handleDownload}
                activeOpacity={0.85}
              >
                <Ionicons name="download-outline" size={18} color={colors.accent} />
                <Text style={styles.downloadText}>{t('tryon.download')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={styles.viewDressButton}
              onPress={() => navigation.navigate('DressDetailScreen', { boutiqueDressId })}
              activeOpacity={0.85}
            >
              <Text style={styles.viewDressText}>{t('tryon.view_dress')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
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

  body: { flex: 1 },

  resultImage: {
    flex: 1,
    width: '100%',
  },
  resultPlaceholder: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  processingText: { fontSize: 16, fontFamily: fonts.sans600, color: colors.text },
  processingSubtext: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted },
  failedText: { fontSize: 16, fontFamily: fonts.sans600, color: colors.error },

  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  statusBadge: {
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  statusText: { fontSize: 13, fontFamily: fonts.sans600 },
  dateText: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textFaint },

  actions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  downloadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 14,
  },
  downloadText: { fontSize: 14, fontFamily: fonts.sans600, color: colors.accent },
  viewDressButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 14,
  },
  viewDressText: { fontSize: 14, fontFamily: fonts.sans700, color: colors.white },
});
