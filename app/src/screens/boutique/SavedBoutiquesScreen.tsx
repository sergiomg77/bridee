import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { getSavedBoutiques, unsaveBoutique } from '../../services/boutique/boutiqueService';
import { getStorageUrl } from '../../utils/image';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { SavedBoutique } from '../../types/boutique';
import { colors, fonts, radii } from '../../theme';

type Props = {
  navigation: {
    goBack(): void;
    navigate(screen: 'BoutiqueProfileScreen', params: { boutiqueId: string }): void;
    navigate(screen: 'BookAppointmentScreen', params: { boutiqueId: string }): void;
  };
};

export default function SavedBoutiquesScreen({ navigation }: Props) {
  const [boutiques, setBoutiques] = useState<SavedBoutique[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function load(isRefresh = false) {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage(null);

    const { data, error } = await getSavedBoutiques();
    if (error) {
      logger.error('SavedBoutiquesScreen: getSavedBoutiques failed', { error });
      setErrorMessage(error);
    } else {
      setBoutiques(data ?? []);
    }

    if (isRefresh) setRefreshing(false);
    else setLoading(false);
  }

  async function handleUnsave(boutiqueId: string) {
    setBoutiques(prev => prev.filter(b => b.boutiques.id !== boutiqueId));
    const { error } = await unsaveBoutique(boutiqueId);
    if (error) {
      logger.error('SavedBoutiquesScreen: unsaveBoutique failed', { error });
      load();
    }
  }

  const filtered = query.trim()
    ? boutiques.filter(b => b.boutiques.name.toLowerCase().includes(query.trim().toLowerCase()))
    : boutiques;

  function renderCard({ item }: { item: SavedBoutique }) {
    const logoUri = item.boutiques.logo_path
      ? getStorageUrl('boutique-logos', item.boutiques.logo_path, 'thumb')
      : null;

    return (
      <View style={styles.card}>
        {/* Cover placeholder — cover photos are not returned by the saved boutiques endpoint */}
        <View style={styles.coverWrapper}>
          <View style={[styles.coverImage, styles.coverPlaceholder]}>
            <Ionicons name="storefront-outline" size={40} color={colors.textFaint} />
          </View>
          <TouchableOpacity
            style={styles.unsaveButton}
            onPress={() => handleUnsave(item.boutiques.id)}
            activeOpacity={0.8}
          >
            <Ionicons name="heart" size={18} color={colors.accent} />
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.cardBody}>
          <View style={styles.nameRow}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logo} resizeMode="cover" />
            ) : null}
            <Text style={styles.boutiqueName} numberOfLines={1}>{item.boutiques.name}</Text>
          </View>

          {item.boutiques.city ? (
            <View style={styles.locationRow}>
              <Ionicons name="location-outline" size={13} color={colors.textMuted} />
              <Text style={styles.locationText}>{item.boutiques.city}</Text>
            </View>
          ) : null}

          {item.boutiques.specialty_tags && item.boutiques.specialty_tags.length > 0 ? (
            <View style={styles.tagsRow}>
              {item.boutiques.specialty_tags.slice(0, 3).map(tag => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* CTAs */}
          <View style={styles.ctaRow}>
            <TouchableOpacity
              style={styles.ctaSecondary}
              onPress={() => navigation.navigate('BoutiqueProfileScreen', { boutiqueId: item.boutiques.id })}
              activeOpacity={0.8}
            >
              <Text style={styles.ctaSecondaryText}>{t('saved_boutiques.view_boutique')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.ctaPrimary}
              onPress={() => navigation.navigate('BookAppointmentScreen', { boutiqueId: item.boutiques.id })}
              activeOpacity={0.85}
            >
              <Text style={styles.ctaPrimaryText}>{t('saved_boutiques.book')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('saved_boutiques.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color={colors.textFaint} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder={t('saved_boutiques.search_placeholder')}
          placeholderTextColor={colors.textFaint}
        />
        {query.length > 0 ? (
          <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
            <Ionicons name="close-circle" size={16} color={colors.textFaint} />
          </TouchableOpacity>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => load()}>
            <Text style={styles.retryText}>{t('common.try_again')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderCard}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.accent} />
          }
          ListEmptyComponent={
            <View style={styles.centered}>
              <Ionicons name="heart-outline" size={48} color={colors.textFaint} />
              <Text style={styles.emptyTitle}>
                {query ? t('search.no_results') : t('saved_boutiques.empty_title')}
              </Text>
              {!query ? (
                <Text style={styles.emptySubtitle}>{t('saved_boutiques.empty_subtitle')}</Text>
              ) : null}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    maxWidth: 430,
    alignSelf: 'center',
    width: '100%',
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center' },
  retryButton: { backgroundColor: colors.accent, borderRadius: radii.pill, paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: colors.white, fontFamily: fonts.sans600, fontSize: 14 },
  emptyTitle: { fontSize: 18, fontFamily: fonts.sans600, color: colors.text, textAlign: 'center' },
  emptySubtitle: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, textAlign: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.canvas,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontFamily: fonts.sans600, color: colors.text },
  headerSpacer: { width: 40 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontFamily: fonts.sans400, fontSize: 14, color: colors.text, padding: 0 },

  list: { paddingHorizontal: 16, paddingVertical: 12, gap: 16, paddingBottom: 32 },

  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  coverWrapper: { position: 'relative' },
  coverImage: { width: '100%', height: 180 },
  coverPlaceholder: { backgroundColor: colors.surfaceMuted, alignItems: 'center', justifyContent: 'center' },
  unsaveButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },

  cardBody: { padding: 16 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  logo: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surfaceMuted },
  boutiqueName: { flex: 1, fontSize: 18, fontFamily: fonts.sans700, color: colors.text },

  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  ratingText: { fontSize: 14, fontFamily: fonts.sans600, color: colors.text },
  reviewCount: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted },

  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 8 },
  locationText: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted },

  aboutText: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted, lineHeight: 20, marginBottom: 10 },

  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 14 },
  tag: {
    backgroundColor: colors.accentSoft,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: { fontSize: 11, color: colors.accent, fontFamily: fonts.sans600 },

  ctaRow: { flexDirection: 'row', gap: 10 },
  ctaSecondary: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: 'center',
  },
  ctaSecondaryText: { fontSize: 14, fontFamily: fonts.sans600, color: colors.accent },
  ctaPrimary: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radii.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
  },
  ctaPrimaryText: { fontSize: 14, fontFamily: fonts.sans600, color: colors.white },
});
