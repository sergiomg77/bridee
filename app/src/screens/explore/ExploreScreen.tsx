import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';

import ScreenHeader from '../../components/shared/ScreenHeader';
import { getExplore, getNearby } from '../../services/dress/dressService';
import { getProfile } from '../../services/profile/profileService';
import { t } from '../../i18n';
import { formatPrice } from '../../utils/currency';
import { getStorageUrl } from '../../utils/image';
import { navigationRef } from '../../navigation/navigationRef';
import type { BoutiqueDress, NearbyCity } from '../../types/dress';
import { sameCity } from '../../utils/city';
import logger from '../../lib/logger';
import { useGuest } from '../../guest/GuestContext';
import { ExploreStackParamList } from '../../types/navigation';
import { colors, fonts, radii, shadows, useResponsive } from '../../theme';

type Props = StackScreenProps<ExploreStackParamList, 'ExploreScreen'>;

type ExploreData = {
  trending: BoutiqueDress[];
  top: BoutiqueDress[];
  new_arrivals: BoutiqueDress[];
  hot_deals: BoutiqueDress[];
};

type FilterTab = 'all' | 'city' | 'marketplace' | 'live';

const CARD_WIDTH = 160;
const CARD_HEIGHT = CARD_WIDTH * 1.35;

export default function ExploreScreen({ navigation }: Props) {
  const [exploreData, setExploreData] = useState<ExploreData | null>(null);
  const [cityDresses, setCityDresses] = useState<BoutiqueDress[]>([]);
  const [nearbyCities, setNearbyCities] = useState<NearbyCity[]>([]);
  // Near Me filters by the boutique's address city. Starts at the bride's profile city; null = all cities.
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { isTablet, wideMaxWidth } = useResponsive();
  const { isGuest } = useGuest();

  useEffect(() => {
    loadData();
  }, [isGuest]);

  async function loadData() {
    setLoading(true);
    setErrorMessage(null);

    const [exploreResult, profileResult] = await Promise.all([
      getExplore(),
      isGuest ? { data: null, error: null } : getProfile(),
    ]);

    if (exploreResult.error) {
      setErrorMessage(exploreResult.error);
    } else {
      const d = exploreResult.data;
      setExploreData({
        trending: d?.trending ?? [],
        top: d?.top ?? [],
        new_arrivals: d?.new_arrivals ?? [],
        hot_deals: d?.hot_deals ?? [],
      });
    }

    if (profileResult.data?.city) {
      setSelectedCity(profileResult.data.city);
    }

    setLoading(false);
  }

  const loadCityDresses = useCallback(async () => {
    setNearbyLoading(true);
    setNearbyError(null);
    const { data, error } = await getNearby(selectedCity);
    if (error || !data) {
      logger.error('ExploreScreen: getNearby failed', { error });
      setNearbyError(error ?? t('common.error'));
    } else {
      setNearbyCities(data.cities);
      setCityDresses(data.dresses);
    }
    setNearbyLoading(false);
  }, [selectedCity]);

  useEffect(() => {
    if (activeTab === 'city') {
      loadCityDresses();
    }
  }, [activeTab, loadCityDresses]);

  // One horizontal row per boutique, in the order the API returned them
  function groupByBoutique(items: BoutiqueDress[]): { name: string; items: BoutiqueDress[] }[] {
    const groups = new Map<string, { name: string; items: BoutiqueDress[] }>();
    for (const item of items) {
      const key = item.boutiques?.id ?? item.boutique_id;
      const group = groups.get(key);
      if (group) group.items.push(item);
      else groups.set(key, { name: item.boutiques?.name ?? '', items: [item] });
    }
    return Array.from(groups.values());
  }

  function renderNearMe() {
    const cityChips: (string | null)[] = [null, ...nearbyCities.map((c) => c.city)];
    const selectedListed = selectedCity === null || nearbyCities.some((c) => sameCity(c.city, selectedCity));
    if (selectedCity && !selectedListed) cityChips.splice(1, 0, selectedCity);

    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cityChips}
        >
          {cityChips.map((city) => {
            const active = city === null ? selectedCity === null : sameCity(city, selectedCity);
            return (
              <TouchableOpacity
                key={city ?? '__all__'}
                testID={`near-me-city-${city ?? 'all'}`}
                style={[styles.cityChip, active && styles.cityChipActive]}
                onPress={() => setSelectedCity(city)}
                activeOpacity={0.75}
              >
                <Text style={[styles.cityChipLabel, active && styles.cityChipLabelActive]}>
                  {city ?? t('explore.all_cities')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {nearbyLoading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : nearbyError ? (
          <View style={styles.centered}>
            <Text style={styles.errorText}>{nearbyError}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={loadCityDresses}>
              <Text style={styles.retryText}>{t('common.try_again')}</Text>
            </TouchableOpacity>
          </View>
        ) : cityDresses.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyText}>
              {selectedCity
                ? t('explore.near_me_empty').replace('{{city}}', selectedCity)
                : t('explore.near_me_no_dresses')}
            </Text>
          </View>
        ) : (
          <>
            {selectedCity ? (
              <Text style={styles.nearMeHint}>
                {t('explore.near_me_hint').replace('{{city}}', selectedCity)}
              </Text>
            ) : null}
            {groupByBoutique(cityDresses).map((group) => (
              <React.Fragment key={group.items[0].id}>{renderSection(group.name, group.items)}</React.Fragment>
            ))}
          </>
        )}
      </ScrollView>
    );
  }

  function handleTabPress(tab: FilterTab) {
    if (tab === 'marketplace') {
      if (navigationRef.isReady()) {
        (navigationRef.current as { navigate?: (name: string) => void } | null)?.navigate?.('Marketplace');
      }
      return;
    }
    if (tab === 'live') {
      Alert.alert(t('explore.live'), t('common.coming_soon'));
      return;
    }
    setActiveTab(tab);
  }

  function handleCardPress(boutiqueDressId: string) {
    navigation.navigate('DressDetailScreen', { boutiqueDressId });
  }

  function renderCard(item: BoutiqueDress, showDiscount = false) {
    const coverPath = item.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
    const imageUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;
    const hasDeal = showDiscount && item.deal_active && item.deal_percent !== null;

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.card}
        onPress={() => handleCardPress(item.id)}
        activeOpacity={0.85}
      >
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.cardImage} resizeMode="cover" />
        ) : (
          <View style={styles.cardImagePlaceholder} />
        )}
        {hasDeal && (
          <View style={styles.dealBadge}>
            <Text style={styles.dealBadgeText}>-{item.deal_percent}%</Text>
          </View>
        )}
        <View style={styles.cardInfo}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.dresses?.title}</Text>
          <Text style={styles.cardBoutique} numberOfLines={1}>{item.boutiques?.name}</Text>
          {item.price_sale !== null && (
            <View style={styles.priceRow}>
              <Text style={styles.cardPrice}>
                {formatPrice(item.price_sale, item.price_currency)}
              </Text>
              {hasDeal && item.price_original !== null && (
                <Text style={styles.cardOriginalPrice}>
                  {formatPrice(item.price_original, item.price_currency)}
                </Text>
              )}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  }

  function renderSection(
    title: string,
    items: BoutiqueDress[] | undefined | null,
    showDiscount = false
  ) {
    if (!items || items.length === 0) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <TouchableOpacity activeOpacity={0.7}>
            <Text style={styles.seeAll}>{t('explore.see_all')}</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sectionList}
          renderItem={({ item }) => renderCard(item, showDiscount)}
        />
      </View>
    );
  }

  const tabs: { key: FilterTab; label: string }[] = [
    { key: 'all', label: t('explore.title') },
    { key: 'city', label: t('explore.near_me') },
    { key: 'marketplace', label: t('marketplace.title') },
    { key: 'live', label: t('explore.live') },
  ];

  return (
    <SafeAreaView style={[styles.container, isTablet && { maxWidth: wideMaxWidth }]}>
      <ScreenHeader title={t('explore.title')} showSearch />

      {/* Filter tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabRow}
        contentContainerStyle={styles.tabContent}
      >
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => handleTabPress(tab.key)}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadData}>
            <Text style={styles.retryText}>{t('common.try_again')}</Text>
          </TouchableOpacity>
        </View>
      ) : activeTab === 'city' ? (
        renderNearMe()
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {exploreData && (
            <>
              {renderSection(t('explore.trending'), exploreData.trending)}
              {renderSection(t('explore.top'), exploreData.top)}
              {renderSection(t('explore.new_arrivals'), exploreData.new_arrivals)}
              {renderSection(t('explore.hot_deals'), exploreData.hot_deals, true)}
            </>
          )}
          {!exploreData && (
            <View style={styles.centered}>
              <Text style={styles.emptyText}>{t('explore.empty')}</Text>
            </View>
          )}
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
  tabRow: {
    flexGrow: 0,
    flexShrink: 0,
    backgroundColor: colors.canvas,
  },
  tabContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: radii.pill,
    backgroundColor: 'transparent',
    marginRight: 4,
  },
  tabActive: {
    backgroundColor: colors.accent,
    ...shadows.button,
  },
  tabLabel: {
    fontSize: 13,
    fontFamily: fonts.sans500,
    color: colors.textMuted,
  },
  tabLabelActive: {
    color: colors.white,
    fontFamily: fonts.sans600,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    minHeight: 200,
  },
  errorText: {
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.error,
    textAlign: 'center',
    marginBottom: 16,
  },
  emptyText: {
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
  },
  retryText: {
    color: colors.white,
    fontFamily: fonts.sans600,
    fontSize: 14,
  },
  section: {
    marginBottom: 24,
  },
  cityChips: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 8,
  },
  cityChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cityChipActive: {
    borderColor: colors.accent,
    backgroundColor: colors.accent,
  },
  cityChipLabel: {
    fontFamily: fonts.sans500,
    fontSize: 13,
    color: colors.textMuted,
  },
  cityChipLabelActive: {
    color: colors.white,
    fontFamily: fonts.sans600,
  },
  nearMeHint: {
    fontFamily: fonts.sans400,
    fontSize: 13,
    color: colors.textMuted,
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontFamily: fonts.serif600,
    color: colors.text,
  },
  seeAll: {
    fontSize: 13,
    color: colors.accent,
    fontFamily: fonts.sans500,
  },
  sectionList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  card: {
    width: CARD_WIDTH,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    overflow: 'hidden',
    marginRight: 4,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },
  cardImage: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
  },
  cardImagePlaceholder: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: colors.surfaceMuted,
  },
  dealBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  dealBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontFamily: fonts.sans700,
  },
  cardInfo: {
    padding: 10,
  },
  cardTitle: {
    fontSize: 13,
    fontFamily: fonts.sans600,
    color: colors.text,
    marginBottom: 2,
  },
  cardBoutique: {
    fontFamily: fonts.sans400,
    fontSize: 11,
    color: colors.textMuted,
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardPrice: {
    fontSize: 12,
    fontFamily: fonts.sans700,
    color: colors.accent,
  },
  cardOriginalPrice: {
    fontFamily: fonts.sans400,
    fontSize: 11,
    color: colors.textFaint,
    textDecorationLine: 'line-through',
  },
});
