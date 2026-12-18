import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';

import { searchDresses } from '../../services/dress/dressService';
import { getStorageUrl } from '../../utils/image';
import { formatPrice } from '../../utils/currency';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { BoutiqueDress } from '../../types/dress';
import type { SearchStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

type Props = StackScreenProps<SearchStackParamList, 'SearchScreen'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_W = Math.min(SCREEN_WIDTH, 430) - 32;

export default function SearchScreen({ navigation }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<BoutiqueDress[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (query.trim().length < 2) {
      setResults([]);
      setHasSearched(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      runSearch(query.trim());
    }, 500);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  async function runSearch(q: string) {
    setSearching(true);
    setHasSearched(true);
    const { data, error } = await searchDresses({ q });
    if (error) {
      logger.error('SearchScreen: searchDresses failed', { error });
    }
    setResults(data ?? []);
    setSearching(false);
  }

  function renderItem({ item }: { item: BoutiqueDress }) {
    const coverPath = item.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
    const imageUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('DressDetailScreen', { boutiqueDressId: item.id })}
        activeOpacity={0.85}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.cardImage} resizeMode="cover" />
        ) : (
          <View style={styles.cardImagePlaceholder} />
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.dresses?.title}</Text>
          <Text style={styles.cardBoutique} numberOfLines={1}>{item.boutiques?.name}</Text>
          {item.price_sale !== null && (
            <Text style={styles.cardPrice}>
              {formatPrice(item.price_sale, item.price_currency)}
            </Text>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Search bar */}
      <View style={styles.searchBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
          <Ionicons name="chevron-back" size={26} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.inputWrapper}>
          <Ionicons name="search-outline" size={18} color={colors.textMuted} style={styles.searchIcon} />
          <TextInput
            style={styles.input}
            value={query}
            onChangeText={setQuery}
            placeholder={t('search.placeholder')}
            placeholderTextColor={colors.textFaint}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => {
              if (query.trim().length >= 2) runSearch(query.trim());
            }}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} activeOpacity={0.7}>
              <Ionicons name="close-circle" size={18} color={colors.textFaint} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {searching ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.searchingText}>{t('search.searching')}</Text>
        </View>
      ) : hasSearched && results.length === 0 ? (
        <View style={styles.centered}>
          <Ionicons name="search-outline" size={48} color={colors.textFaint} />
          <Text style={styles.noResultsText}>{t('search.no_results')}</Text>
          <Text style={styles.tryDifferentText}>{t('search.try_different')}</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          style={styles.flatList}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            results.length > 0 ? (
              <Text style={styles.resultCount}>{results.length} results</Text>
            ) : null
          }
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

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  backButton: { padding: 4 },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  searchIcon: {},
  input: {
    flex: 1,
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.text,
    padding: 0,
  },

  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  searchingText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, marginTop: 12 },
  noResultsText: { fontSize: 18, fontFamily: fonts.sans600, color: colors.text, marginTop: 16, marginBottom: 8 },
  tryDifferentText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, textAlign: 'center' },

  flatList: { flex: 1 },
  list: { padding: 16, gap: 12 },
  resultCount: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted, marginBottom: 8 },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    overflow: 'hidden',
    flexDirection: 'row',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  cardImage: { width: 90, height: 110 },
  cardImagePlaceholder: { width: 90, height: 110, backgroundColor: colors.surfaceMuted },
  cardInfo: { flex: 1, padding: 14, justifyContent: 'center', gap: 4 },
  cardTitle: { fontSize: 15, fontFamily: fonts.sans600, color: colors.text },
  cardBoutique: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted },
  cardPrice: { fontSize: 14, fontFamily: fonts.sans700, color: colors.accent },
});
