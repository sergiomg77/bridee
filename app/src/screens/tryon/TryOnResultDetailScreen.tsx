import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { supabase } from '../../lib/supabase';
import logger from '../../lib/logger';
import { createSignedUrl } from '../../services/tryon/tryonResultService';
import { TryOnStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<TryOnStackParamList, 'TryOnResultDetailScreen'>;

type TryOnJob = {
  result_path: string | null;
};

export default function TryOnResultDetailScreen({ navigation, route }: Props) {
  const { jobId, dressId } = route.params;
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('tryon_queue')
        .select('id, result_path, dress_id')
        .eq('id', jobId)
        .single();

      if (error) {
        logger.error('TryOnResultDetailScreen: failed to fetch job', error);
        setErrorMessage('Could not load this try-on result.');
        setLoading(false);
        return;
      }

      const fetchedJob = data as TryOnJob;

      if (fetchedJob.result_path) {
        const { data: url, error: urlError } = await createSignedUrl(
          supabase,
          'tryon-photos',
          fetchedJob.result_path,
          3600
        );
        if (urlError) {
          setErrorMessage('Could not load the result image.');
        } else {
          setSignedUrl(url);
        }
      }

      setLoading(false);
    }

    load();
  }, [jobId]);

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.white} />
        </TouchableOpacity>
      </SafeAreaView>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : signedUrl ? (
        <Image source={{ uri: signedUrl }} style={styles.fullImage} resizeMode="contain" />
      ) : (
        <View style={styles.centered}>
          <Text style={styles.errorText}>No result image available.</Text>
        </View>
      )}

      {!loading && !errorMessage && dressId ? (
        <SafeAreaView style={styles.bottomSafe}>
          <TouchableOpacity
            style={styles.viewDressButton}
            onPress={() => navigation.navigate('DressDetailScreen', { dressId })}
            activeOpacity={0.85}
          >
            <Text style={styles.viewDressText}>View Dress</Text>
          </TouchableOpacity>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  safeArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  backButton: {
    margin: 16,
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.overlayGlass,
    borderWidth: 1,
    borderColor: colors.overlayGlassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    flex: 1,
    width: '100%',
  },
  bottomSafe: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  viewDressButton: {
    margin: 24,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 16,
    alignItems: 'center',
  },
  viewDressText: {
    fontSize: 16,
    fontFamily: fonts.sans700,
    color: colors.white,
    letterSpacing: 0.5,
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
    color: colors.textFaint,
    textAlign: 'center',
  },
});
