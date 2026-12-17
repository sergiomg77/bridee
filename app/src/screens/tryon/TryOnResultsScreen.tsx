import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import ScreenHeader from '../../components/shared/ScreenHeader';
import { supabase } from '../../lib/supabase';
import logger from '../../lib/logger';
import { fetchTryOnResults, markResultAsSeen, createSignedUrl, TryOnResult } from '../../services/tryon/tryonResultService';
import { TryOnStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<TryOnStackParamList, 'TryOnResultsScreen'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = (SCREEN_WIDTH - 48) / 2;

export default function TryOnResultsScreen({ navigation }: Props) {
  const [results, setResults] = useState<TryOnResult[]>([]);
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        setLoading(true);
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          logger.error('TryOnResultsScreen: failed to get session', sessionError);
          setErrorMessage('Could not load your try-on results.');
          setLoading(false);
          return;
        }

        const userId = sessionData.session?.user.id;
        if (!userId) {
          setLoading(false);
          return;
        }

        const { data, error } = await fetchTryOnResults(supabase, userId);
        if (error) {
          setErrorMessage(error.message);
          setLoading(false);
          return;
        }

        const fetched = data ?? [];
        setResults(fetched);
        setLoading(false);

        const urlMap: Record<string, string> = {};
        await Promise.all(
          fetched.map(async (item) => {
            if (!item.result_path) return;
            const { data: signedUrl } = await createSignedUrl(supabase, 'tryon-photos', item.result_path, 3600);
            if (signedUrl) urlMap[item.id] = signedUrl;
          })
        );
        setSignedUrls(urlMap);
      }

      load();
    }, [])
  );

  async function handleCardPress(item: TryOnResult) {
    await markResultAsSeen(supabase, item.id);
    setResults((prev) =>
      prev.map((r) => (r.id === item.id ? { ...r, seen_at: new Date().toISOString() } : r))
    );
    navigation.navigate('TryOnResultDetailScreen', {
      jobId: item.id,
      dressId: item.dress_id ?? '',
    });
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Try On" />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="sparkles-outline" size={48} color={colors.textFaint} />
          <Text style={styles.emptyTitle}>No try-ons yet</Text>
          <Text style={styles.emptySubtitle}>
            Find a dress and tap Try it on to get started.
          </Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.row}
          renderItem={({ item }) => {
            const isUnseen = item.seen_at === null;
            const signedUrl = signedUrls[item.id];
            return (
              <TouchableOpacity
                style={styles.card}
                onPress={() => handleCardPress(item)}
                activeOpacity={0.85}
              >
                {signedUrl ? (
                  <Image source={{ uri: signedUrl }} style={styles.image} resizeMode="cover" />
                ) : (
                  <View style={styles.imagePlaceholder} />
                )}
                {isUnseen && <View style={styles.unseenBadge} />}
              </TouchableOpacity>
            );
          }}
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
  grid: {
    padding: 16,
  },
  row: {
    justifyContent: 'space-between',
  },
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
  image: {
    width: '100%',
    height: CARD_WIDTH * 1.3,
  },
  imagePlaceholder: {
    width: '100%',
    height: CARD_WIDTH * 1.3,
    backgroundColor: colors.surfaceMuted,
  },
  unseenBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.white,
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
});
