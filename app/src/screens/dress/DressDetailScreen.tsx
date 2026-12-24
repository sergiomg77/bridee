import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Modal,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { getDressDetail, getSimilar } from '../../services/dress/dressService';
import { getBoutique } from '../../services/boutique/boutiqueService';
import { getStorageUrl } from '../../utils/image';
import { formatPrice } from '../../utils/currency';
import { t, tDress } from '../../i18n';
import logger from '../../lib/logger';
import ReviewsSection from '../../components/reviews/ReviewsSection';
import { usePageTitle } from '../../guest/usePageTitle';
import type { BoutiqueDress } from '../../types/dress';
import type { Boutique } from '../../types/boutique';
import type { DiscoverStackParamList } from '../../types/navigation';
import { colors, fonts, radii, useResponsive, gridLayout, PHONE_MAX_WIDTH } from '../../theme';

// Minimal navigation interface — compatible with DiscoverStack, ExploreStack, SavedStack
type Props = {
  navigation: {
    goBack: () => void;
    navigate(screen: 'DressDetailScreen', params: { boutiqueDressId: string }): void;
    navigate(screen: 'BoutiqueProfileScreen', params: { boutiqueId: string }): void;
    navigate(screen: 'TryOnScreen', params: { boutiqueDressId: string }): void;
  };
  route: RouteProp<DiscoverStackParamList, 'DressDetailScreen'>;
};

// Widest the photo gets on web (desktop: left column; tablet: centred above the details)
const WEB_CAROUSEL_MAX_W = 560;
const DETAILS_PADDING = 20;

export default function DressDetailScreen({ route, navigation }: Props) {
  const { boutiqueDressId } = route.params;

  const [dress, setDress] = useState<BoutiqueDress | null>(null);
  const [similar, setSimilar] = useState<BoutiqueDress[]>([]);
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(true);
  const [aboutOpen, setAboutOpen] = useState(false);

  usePageTitle(dress ? [dress.dresses?.title, dress.boutiques?.name, 'Bridee'].filter(Boolean).join(' | ') : null);

  const modalCarouselRef = useRef<ScrollView>(null);

  const { width: SCREEN_W, height: SCREEN_H, isTablet, isDesktop, wideMaxWidth } = useResponsive();
  // Desktop web: photo on the left, details on the right
  const twoColumn = isDesktop;
  const containerW = isTablet ? wideMaxWidth : Math.min(SCREEN_W, PHONE_MAX_WIDTH);
  // Web: also keep the whole photo on screen (3:4), leaving room for the action bar
  const CAROUSEL_W = isTablet
    ? Math.floor(
        Math.min(
          WEB_CAROUSEL_MAX_W,
          twoColumn ? containerW * 0.5 : containerW,
          Math.max((SCREEN_H - 120) * (3 / 4), 280),
        ),
      )
    : containerW;
  const CAROUSEL_HEIGHT = CAROUSEL_W * (4 / 3);
  const carouselSize = { width: CAROUSEL_W, height: CAROUSEL_HEIGHT };
  const detailsW = twoColumn ? containerW - CAROUSEL_W - 16 : isTablet ? Math.min(containerW, 760) : containerW;
  const similarGrid = gridLayout(detailsW, {
    minCard: 150,
    maxColumns: isTablet ? 4 : 2,
    gap: 12,
    padding: DETAILS_PADDING,
  });
  const modalPageSize = { width: SCREEN_W, height: SCREEN_H };
  const containerStyle = [styles.container, isTablet && { maxWidth: wideMaxWidth }];

  useEffect(() => {
    async function load() {
      const [dressResult, similarResult] = await Promise.all([
        getDressDetail(boutiqueDressId),
        getSimilar(boutiqueDressId),
      ]);

      if (dressResult.error || !dressResult.data) {
        setErrorMessage(dressResult.error ?? t('dress_detail.not_found'));
        setLoading(false);
        return;
      }

      setDress(dressResult.data);
      setSimilar(similarResult.data ?? []);

      const boutiqueResult = await getBoutique(dressResult.data.boutique_id);
      if (boutiqueResult.data) setBoutique(boutiqueResult.data);

      setLoading(false);
    }
    load();
  }, [boutiqueDressId]);

  useEffect(() => {
    if (modalVisible && modalCarouselRef.current && activeIndex > 0) {
      modalCarouselRef.current.scrollTo({ x: activeIndex * SCREEN_W, animated: false });
    }
  }, [modalVisible]);

  async function handleShare() {
    if (!dress) return;
    try {
      await Share.share({
        message: t('dress_detail.share_message')
          .replace('{{dress}}', dress.dresses?.title ?? '')
          .replace('{{boutique}}', dress.boutiques?.name ?? ''),
      });
    } catch (err) {
      logger.error('DressDetailScreen: share failed', err);
    }
  }

  function handleTryOn() {
    navigation.navigate('TryOnScreen', { boutiqueDressId });
  }

  if (loading) {
    return (
      <SafeAreaView style={containerStyle}>
        <View style={styles.backRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (errorMessage || !dress) {
    return (
      <SafeAreaView style={containerStyle}>
        <View style={styles.backRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage ?? t('dress_detail.not_found')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const photos = [...(dress.dresses?.dress_photos ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const d = dress.dresses;

  // Short facts shown as chips under the photo
  const quickFacts = [d.silhouette, d.color_name, d.availability, d.condition].filter(
    (v): v is string => typeof v === 'string' && v.length > 0,
  );

  // Everything else goes in the collapsible Details table
  const detailRows = [
    { label: t('dress_detail.designer'), value: d.designer },
    { label: t('dress_detail.fabric'), value: d.fabric && d.fabric.length > 0 ? d.fabric.map(tDress).join(', ') : null },
    { label: t('dress_detail.style_tags'), value: d.style_tags && d.style_tags.length > 0 ? d.style_tags.map(tDress).join(', ') : null },
    {
      label: t('dress_detail.additional_services'),
      value: d.additional_services && d.additional_services.length > 0 ? d.additional_services.map(tDress).join(', ') : null,
    },
    { label: t('dress_detail.sku'), value: dress.sku },
  ].filter((row): row is { label: string; value: string } => typeof row.value === 'string' && row.value.length > 0);

  return (
    <SafeAreaView style={containerStyle} edges={['top', 'left', 'right']}>
      {/* Full-screen photo modal */}
      <Modal
        visible={modalVisible}
        transparent={false}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent
      >
        <View style={styles.modalContainer}>
          <ScrollView
            ref={modalCarouselRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEnabled={photos.length > 1}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_W);
              setActiveIndex(idx);
            }}
            style={styles.modalScroll}
          >
            {photos.map((photo) => (
              <TouchableOpacity
                key={photo.id}
                activeOpacity={1}
                onPress={() => setModalVisible(false)}
                style={[styles.modalPage, modalPageSize]}
              >
                <Image
                  source={{ uri: getStorageUrl('dress-photos', photo.path, 'zoom') }}
                  style={modalPageSize}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
          {photos.length > 1 && (
            <View style={styles.dotsContainer}>
              {photos.map((_, i) => (
                <View key={i} style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotInactive]} />
              ))}
            </View>
          )}
          <SafeAreaView style={styles.modalClose}>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={28} color={colors.white} />
            </TouchableOpacity>
          </SafeAreaView>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={twoColumn ? styles.twoColumn : undefined}>
        {/* Photo carousel with name + price on top, so a screenshot carries the key facts */}
        <View style={[styles.carouselContainer, carouselSize, isTablet && styles.carouselWeb, twoColumn && styles.carouselLeft]}>
          {photos.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEnabled={photos.length > 1}
              onMomentumScrollEnd={(e) => {
                const idx = Math.round(e.nativeEvent.contentOffset.x / CAROUSEL_W);
                setActiveIndex(idx);
              }}
              style={carouselSize}
            >
              {photos.map((photo) => (
                <TouchableOpacity
                  key={photo.id}
                  activeOpacity={0.95}
                  onPress={() => setModalVisible(true)}
                  style={carouselSize}
                >
                  <Image
                    source={{ uri: getStorageUrl('dress-photos', photo.path, 'large') }}
                    style={carouselSize}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={[styles.imagePlaceholder, carouselSize]} />
          )}

          <LinearGradient
            colors={['transparent', 'rgba(58,46,43,0.65)']}
            style={styles.photoOverlay}
            pointerEvents="none"
          >
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={2}>{d.title}</Text>
              {dress.deal_active && dress.deal_percent !== null && (
                <View style={styles.dealBadge}>
                  <Text style={styles.dealText}>-{dress.deal_percent}%</Text>
                </View>
              )}
            </View>
            <Text style={styles.boutiqueLine} numberOfLines={1}>
              {dress.boutiques?.name ?? ''}{dress.boutiques?.city ? ` · ${dress.boutiques.city}` : ''}
            </Text>
            {dress.price_sale !== null && (
              <View style={styles.priceRow}>
                <Text style={styles.salePrice}>{formatPrice(dress.price_sale, dress.price_currency)}</Text>
                {dress.price_original !== null && (
                  <Text style={styles.strikePrice}>{formatPrice(dress.price_original, dress.price_currency)}</Text>
                )}
                <Text style={styles.priceTag}>{t('dress_detail.buy')}</Text>
              </View>
            )}
            {dress.price_rental !== null && (
              <View style={styles.priceRow}>
                <Text style={styles.rentalPrice}>{formatPrice(dress.price_rental, dress.price_currency)}</Text>
                {dress.price_rental_original !== null && (
                  <Text style={styles.strikePrice}>{formatPrice(dress.price_rental_original, dress.price_currency)}</Text>
                )}
                <Text style={styles.priceTag}>{t('dress_detail.rental')}</Text>
              </View>
            )}
            {dress.price_range_min !== null && dress.price_range_max !== null && (
              <Text style={styles.priceRange}>
                {t('common.from')} {formatPrice(dress.price_range_min, dress.price_currency)} – {formatPrice(dress.price_range_max, dress.price_currency)}
              </Text>
            )}
          </LinearGradient>

          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </TouchableOpacity>

          {/* Share icons float on the photo edge */}
          <View style={styles.shareColumn}>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="share-social-outline" size={17} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="logo-tiktok" size={16} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="logo-instagram" size={16} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="logo-facebook" size={16} color={colors.text} />
            </TouchableOpacity>
          </View>

          {photos.length > 1 && (
            <View style={styles.dotsContainer}>
              {photos.map((_, i) => (
                <View key={i} style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotInactive]} />
              ))}
            </View>
          )}
        </View>

        {/* Detail content */}
        <View style={[styles.details, isTablet && { width: detailsW, alignSelf: twoColumn ? 'flex-start' : 'center' }]}>
          {d.subtitle ? <Text style={styles.subtitle}>{d.subtitle}</Text> : null}

          {quickFacts.length > 0 && (
            <View style={styles.chipRow}>
              {quickFacts.map((fact) => (
                <View key={fact} style={styles.tagChip}>
                  <Text style={styles.chipText}>{tDress(fact)}</Text>
                </View>
              ))}
            </View>
          )}

          {dress.available_sizes && dress.available_sizes.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.sizes')}</Text>
              <View style={styles.chipRow}>
                {dress.available_sizes.map((size) => (
                  <View key={size} style={styles.chip}>
                    <Text style={styles.chipText}>{size}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Details (collapsible) */}
          {detailRows.length > 0 && (
            <View style={styles.accordion}>
              <TouchableOpacity style={styles.accordionHeader} onPress={() => setDetailsOpen((v) => !v)} activeOpacity={0.7}>
                <Text style={styles.accordionTitle}>{t('dress_detail.details')}</Text>
                <Ionicons name={detailsOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.text} />
              </TouchableOpacity>
              {detailsOpen && (
                <View style={styles.detailTable}>
                  {detailRows.map((row) => (
                    <View key={row.label} style={styles.detailRow}>
                      <Text style={styles.detailLabel}>{row.label}</Text>
                      <Text style={styles.detailValue}>{row.value}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* About this dress (collapsible) */}
          {d.long_description ? (
            <View style={styles.accordion}>
              <TouchableOpacity style={styles.accordionHeader} onPress={() => setAboutOpen((v) => !v)} activeOpacity={0.7}>
                <Text style={styles.accordionTitle}>{t('dress_detail.about')}</Text>
                <Ionicons name={aboutOpen ? 'chevron-up' : 'chevron-down'} size={16} color={colors.text} />
              </TouchableOpacity>
              {aboutOpen && <Text style={styles.description}>{d.long_description}</Text>}
            </View>
          ) : null}

          {/* Better Together — boutique services */}
          {boutique && (boutique.services ?? []).length > 0 && (
            <View style={styles.sectionSpaced}>
              <Text style={styles.label}>{t('dress_detail.better_together')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serviceList}>
                {(boutique.services ?? []).map((svc) => (
                  <View key={svc.id} style={styles.serviceCard}>
                    <Ionicons name="checkmark-circle-outline" size={16} color={colors.accent} />
                    <Text style={styles.serviceText}>{svc.name}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Reviews */}
          <View style={styles.sectionSpaced}>
            <Text style={styles.label}>{t('boutique.reviews')}</Text>
            <ReviewsSection targetType="dress" targetId={boutiqueDressId} targetName={d.title} />
          </View>

          {/* Similar Styles */}
          {similar.length > 0 && (
            <View style={styles.sectionSpaced}>
              <Text style={styles.label}>{t('dress_detail.similar_styles')}</Text>
              <View style={styles.similarGrid}>
                {similar.slice(0, 6).map((item) => {
                  const coverPath = item.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
                  const imgUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.similarCard, { width: similarGrid.cardWidth }]}
                      onPress={() => navigation.navigate('DressDetailScreen', { boutiqueDressId: item.id })}
                      activeOpacity={0.85}
                    >
                      {imgUri ? (
                        <Image source={{ uri: imgUri }} style={[styles.similarImage, { height: similarGrid.cardWidth * 1.3 }]} resizeMode="cover" />
                      ) : (
                        <View style={[styles.similarPlaceholder, { height: similarGrid.cardWidth * 1.3 }]} />
                      )}
                      <View style={styles.similarInfo}>
                        <Text style={styles.similarTitle} numberOfLines={1}>{item.dresses?.title}</Text>
                        <Text style={styles.similarBoutique} numberOfLines={1}>{item.boutiques?.name}</Text>
                        {item.price_sale !== null && (
                          <Text style={styles.similarPrice}>{formatPrice(item.price_sale, item.price_currency)}</Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}
        </View>
        </View>
      </ScrollView>

      {/* Pinned actions: always visible above the tab bar */}
      <View style={styles.ctaBar}>
        <TouchableOpacity testID="dress-tryon-button" style={styles.ctaSecondary} onPress={handleTryOn} activeOpacity={0.85}>
          <Ionicons name="sparkles-outline" size={16} color={colors.accentPressed} />
          <Text style={styles.ctaSecondaryText}>{t('dress_detail.virtual_try_on')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.ctaPrimary}
          onPress={() => navigation.navigate('BoutiqueProfileScreen', { boutiqueId: dress.boutique_id })}
          activeOpacity={0.85}
        >
          <Text style={styles.ctaPrimaryText}>{t('dress_detail.see_boutique')}</Text>
        </TouchableOpacity>
      </View>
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
  backRow: {
    padding: 16,
  },
  scrollContent: { paddingBottom: 16 },

  // Carousel
  twoColumn: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingTop: 16,
  },
  carouselContainer: {
    position: 'relative',
  },
  // Web: rounded photo, centred when it is narrower than the page
  carouselWeb: {
    alignSelf: 'center',
    borderRadius: radii.hero,
    overflow: 'hidden',
  },
  carouselLeft: {
    alignSelf: 'flex-start',
    marginLeft: 16,
  },
  imagePlaceholder: {
    backgroundColor: colors.surfaceMuted,
  },
  photoOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 64,
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingRight: 64,
  },
  backButton: {
    position: 'absolute',
    top: 12,
    left: 16,
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  shareColumn: {
    position: 'absolute',
    top: 12,
    right: 14,
    gap: 8,
  },
  shareIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotActive: { backgroundColor: colors.accent },
  dotInactive: { backgroundColor: 'rgba(255,255,255,0.6)' },

  // Modal
  modalContainer: { flex: 1, backgroundColor: colors.black },
  modalScroll: { flex: 1 },
  modalPage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 16,
  },

  // Name + price on the photo
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flexShrink: 1,
    fontSize: 20,
    fontFamily: fonts.serif700,
    color: colors.white,
  },
  dealBadge: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  dealText: {
    color: colors.white,
    fontSize: 11,
    fontFamily: fonts.sans700,
  },
  boutiqueLine: {
    fontFamily: fonts.sans400,
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 1,
    marginBottom: 4,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 3,
  },
  salePrice: {
    fontSize: 17,
    fontFamily: fonts.serif700,
    color: colors.white,
  },
  rentalPrice: {
    fontSize: 14,
    fontFamily: fonts.sans600,
    color: colors.white,
  },
  strikePrice: {
    fontFamily: fonts.sans400,
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
    textDecorationLine: 'line-through',
  },
  priceTag: {
    fontFamily: fonts.sans400,
    fontSize: 10,
    color: colors.white,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  priceRange: {
    fontFamily: fonts.sans400,
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 3,
  },

  // Detail
  details: { paddingHorizontal: DETAILS_PADDING, paddingTop: 14 },
  subtitle: {
    fontFamily: fonts.sans400,
    fontSize: 13,
    lineHeight: 19,
    color: colors.textMuted,
    marginBottom: 10,
  },
  section: { marginTop: 14 },
  sectionSpaced: { marginTop: 20 },
  label: {
    fontSize: 10,
    fontFamily: fonts.sans600,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: colors.surface,
  },
  tagChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontSize: 12, color: colors.text, fontFamily: fonts.sans500 },

  // Collapsible sections
  accordion: {
    marginTop: 14,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  accordionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  accordionTitle: { fontSize: 13, fontFamily: fonts.sans600, color: colors.text },
  detailTable: { paddingBottom: 4 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  detailLabel: { fontFamily: fonts.sans400, fontSize: 12, color: colors.textMuted },
  detailValue: { flexShrink: 1, textAlign: 'right', fontFamily: fonts.sans500, fontSize: 12, color: colors.text },
  description: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted, lineHeight: 19, paddingBottom: 8 },

  // Pinned CTA bar
  ctaBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.canvas,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  ctaSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 11,
  },
  ctaSecondaryText: { fontSize: 13, fontFamily: fonts.sans600, color: colors.accentPressed },
  ctaPrimary: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 11,
  },
  ctaPrimaryText: { fontSize: 13, fontFamily: fonts.sans700, color: colors.white },

  // Better Together
  serviceList: { paddingBottom: 4, gap: 8 },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  serviceText: { fontSize: 12, color: colors.text, fontFamily: fonts.sans500 },

  // Similar Styles
  similarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  similarCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  similarImage: {
    width: '100%',
  },
  similarPlaceholder: {
    width: '100%',
    backgroundColor: colors.surfaceMuted,
  },
  similarInfo: { padding: 10 },
  similarTitle: { fontSize: 12, fontFamily: fonts.sans600, color: colors.text, marginBottom: 2 },
  similarBoutique: { fontFamily: fonts.sans400, fontSize: 11, color: colors.textMuted, marginBottom: 3 },
  similarPrice: { fontSize: 12, fontFamily: fonts.sans700, color: colors.accentPressed },

  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center' },
});
