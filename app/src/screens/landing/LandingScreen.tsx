import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { StackScreenProps } from '@react-navigation/stack';

import { usePageTitle } from '../../guest/usePageTitle';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import { getExplore } from '../../services/dress/dressService';
import { colors, fonts, gridLayout, radii, useResponsive } from '../../theme';
import type { BoutiqueDress } from '../../types/dress';
import type { RootStackParamList } from '../../types/navigation';
import { formatPrice } from '../../utils/currency';
import { getStorageUrl } from '../../utils/image';

type Props = StackScreenProps<RootStackParamList, 'Landing'>;

const PAGE_MAX_WIDTH = 1080;
const PAGE_PADDING = 20;
const GRID_GAP = 14;

const STEPS = [
  { icon: 'heart-outline', key: 'step1' },
  { icon: 'sparkles-outline', key: 'step2' },
  { icon: 'calendar-outline', key: 'step3' },
] as const;

const AUDIENCES = ['brides', 'boutiques'] as const;

// Web only: the public front page for visitors who aren't signed in. server/pages.ts sends
// the same message as plain HTML for search engines, so keep the two in step.
export default function LandingScreen({ navigation }: Props) {
  const [dresses, setDresses] = useState<BoutiqueDress[]>([]);
  const { width, isTablet } = useResponsive();
  const pageWidth = Math.min(width, PAGE_MAX_WIDTH);
  const grid = gridLayout(pageWidth, {
    minCard: 150,
    maxColumns: isTablet ? 4 : 2,
    gap: GRID_GAP,
    padding: PAGE_PADDING,
  });

  usePageTitle(t('landing.title'));

  useEffect(() => {
    let active = true;
    getExplore().then(({ data, error }) => {
      // The page still works without the dress strip
      if (error) logger.error('LandingScreen: getExplore failed', { error });
      if (active) setDresses(data?.new_arrivals ?? []);
    });
    return () => {
      active = false;
    };
  }, []);

  function openDiscover() {
    navigation.navigate('MainTabs', { screen: 'Home', params: { screen: 'DiscoverScreen' } });
  }

  function openDress(boutiqueDressId: string) {
    navigation.navigate('MainTabs', {
      screen: 'Home',
      params: { screen: 'DressDetailScreen', params: { boutiqueDressId }, initial: false },
    });
  }

  function renderDress(item: BoutiqueDress) {
    const cover = item.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
    const imageSize = { width: grid.cardWidth, height: Math.round(grid.cardWidth * 1.35) };

    return (
      <TouchableOpacity
        key={item.id}
        testID="landing-dress"
        style={{ width: grid.cardWidth }}
        onPress={() => openDress(item.id)}
        activeOpacity={0.85}
      >
        {cover ? (
          <Image
            source={{ uri: getStorageUrl('dress-photos', cover, 'card') }}
            style={[styles.dressImage, imageSize]}
            resizeMode="cover"
          />
        ) : (
          <View style={[styles.dressImage, imageSize]} />
        )}
        <Text style={styles.dressTitle} numberOfLines={1}>{item.dresses?.title}</Text>
        <Text style={styles.dressMeta} numberOfLines={1}>{item.boutiques?.name}</Text>
        {item.price_sale !== null ? (
          <Text style={styles.dressPrice}>{formatPrice(item.price_sale, item.price_currency)}</Text>
        ) : null}
      </TouchableOpacity>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView testID="landing" contentContainerStyle={styles.scroll}>
        <View style={[styles.page, { width: pageWidth }]}>
          <View style={styles.header}>
            <Text style={styles.brand}>Bridee</Text>
            <TouchableOpacity testID="landing-sign-in" onPress={() => navigation.navigate('SignIn')} activeOpacity={0.7}>
              <Text style={styles.signIn}>{t('landing.sign_in')}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.hero, isTablet && styles.heroWide]}>
            <Text accessibilityRole="header" style={[styles.heroTitle, isTablet && styles.heroTitleWide]}>
              {t('landing.hero_title')}
            </Text>
            <Text style={styles.heroBody}>{t('landing.hero_body')}</Text>
            <View style={styles.actions}>
              <TouchableOpacity testID="landing-browse" style={styles.primary} onPress={openDiscover} activeOpacity={0.85}>
                <Text style={styles.primaryText}>{t('landing.browse')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondary}
                onPress={() => navigation.navigate('SignIn', { mode: 'signup' })}
                activeOpacity={0.85}
              >
                <Text style={styles.secondaryText}>{t('landing.sign_up')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {dresses.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t('landing.new_title')}</Text>
              <View style={styles.grid}>{dresses.slice(0, 8).map(renderDress)}</View>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('landing.how_title')}</Text>
            <View style={[styles.columns, isTablet && styles.columnsWide]}>
              {STEPS.map(({ icon, key }) => (
                <View key={key} style={[styles.column, isTablet && styles.columnWide]}>
                  <Ionicons name={icon} size={24} color={colors.accentPressed} />
                  <Text style={styles.columnTitle}>{t(`landing.${key}_title`)}</Text>
                  <Text style={styles.columnBody}>{t(`landing.${key}_body`)}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('landing.who_title')}</Text>
            <View style={[styles.columns, isTablet && styles.columnsWide]}>
              {AUDIENCES.map((key) => (
                <View key={key} style={[styles.column, isTablet && styles.columnWide]}>
                  <Text style={styles.columnTitle}>{t(`landing.who_${key}_title`)}</Text>
                  <Text style={styles.columnBody}>{t(`landing.who_${key}_body`)}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.canvas },
  scroll: { alignItems: 'center', paddingBottom: 56 },
  page: { paddingHorizontal: PAGE_PADDING },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
  },
  brand: { fontFamily: fonts.serif700, fontSize: 28, letterSpacing: 1, color: colors.accent },
  signIn: { fontFamily: fonts.sans600, fontSize: 15, color: colors.text, padding: 8 },

  hero: { paddingTop: 28, paddingBottom: 12, maxWidth: 620 },
  heroWide: { paddingTop: 56, paddingBottom: 24 },
  heroTitle: { fontFamily: fonts.serif600, fontSize: 40, lineHeight: 46, letterSpacing: -1, color: colors.text },
  heroTitleWide: { fontSize: 60, lineHeight: 66 },
  heroBody: { fontFamily: fonts.sans400, fontSize: 17, lineHeight: 27, color: colors.textMuted, marginTop: 16 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 26 },
  primary: { backgroundColor: colors.accent, borderRadius: radii.pill, paddingHorizontal: 26, paddingVertical: 14 },
  primaryText: { fontFamily: fonts.sans700, fontSize: 15, color: colors.white },
  secondary: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  secondaryText: { fontFamily: fonts.sans600, fontSize: 15, color: colors.accentPressed },

  section: { marginTop: 44 },
  sectionTitle: { fontFamily: fonts.serif600, fontSize: 26, color: colors.text, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: GRID_GAP, rowGap: 22 },
  dressImage: { borderRadius: radii.card, backgroundColor: colors.surfaceMuted },
  dressTitle: { fontFamily: fonts.sans600, fontSize: 14, color: colors.text, marginTop: 10 },
  dressMeta: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  dressPrice: { fontFamily: fonts.sans700, fontSize: 13, color: colors.accentPressed, marginTop: 3 },

  columns: { gap: 24 },
  columnsWide: { flexDirection: 'row', gap: 32 },
  column: { gap: 6 },
  columnWide: { flex: 1 },
  columnTitle: { fontFamily: fonts.sans600, fontSize: 17, color: colors.text, marginTop: 4 },
  columnBody: { fontFamily: fonts.sans400, fontSize: 15, lineHeight: 23, color: colors.textMuted },
});
