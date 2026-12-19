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
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import { getDressDetail, getSimilar } from '../../services/dress/dressService';
import { getBoutique } from '../../services/boutique/boutiqueService';
import { getStorageUrl } from '../../utils/image';
import { formatPrice } from '../../utils/currency';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { BoutiqueDress } from '../../types/dress';
import type { Boutique } from '../../types/boutique';
import type { DiscoverStackParamList } from '../../types/navigation';
import { colors, fonts, radii } from '../../theme';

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

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const CAROUSEL_W = Math.min(SCREEN_W, 430);
const CAROUSEL_HEIGHT = CAROUSEL_W * (4 / 3);
const SIMILAR_CARD_W = (SCREEN_W - 48) / 2;

export default function DressDetailScreen({ route, navigation }: Props) {
  const { boutiqueDressId } = route.params;

  const [dress, setDress] = useState<BoutiqueDress | null>(null);
  const [similar, setSimilar] = useState<BoutiqueDress[]>([]);
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [modalVisible, setModalVisible] = useState(false);

  const modalCarouselRef = useRef<ScrollView>(null);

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
      await Share.share({ message: `${dress.dresses?.title ?? ''} — ${dress.boutiques?.name ?? ''} on Bridee` });
    } catch (err) {
      logger.error('DressDetailScreen: share failed', err);
    }
  }

  function handleTryOn() {
    navigation.navigate('TryOnScreen', { boutiqueDressId });
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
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
      <SafeAreaView style={styles.container}>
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

  function renderInfoChip(label: string, value: string | null | undefined) {
    if (!value) return null;
    return (
      <View key={label} style={styles.infoChip}>
        <Text style={styles.infoChipLabel}>{label}</Text>
        <Text style={styles.infoChipValue}>{value}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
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
                style={styles.modalPage}
              >
                <Image
                  source={{ uri: getStorageUrl('dress-photos', photo.path, 'zoom') }}
                  style={styles.modalImage}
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

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Photo carousel */}
        <View style={styles.carouselContainer}>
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
              style={styles.carousel}
            >
              {photos.map((photo) => (
                <TouchableOpacity
                  key={photo.id}
                  activeOpacity={0.95}
                  onPress={() => setModalVisible(true)}
                  style={styles.carouselPage}
                >
                  <Image
                    source={{ uri: getStorageUrl('dress-photos', photo.path, 'large') }}
                    style={styles.carouselImage}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.imagePlaceholder} />
          )}

          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </TouchableOpacity>

          {photos.length > 1 && (
            <View style={styles.dotsContainer}>
              {photos.map((_, i) => (
                <View key={i} style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotInactive]} />
              ))}
            </View>
          )}
        </View>

        {/* Detail content */}
        <View style={styles.details}>

          {/* Title + deal badge */}
          <View style={styles.titleRow}>
            <Text style={styles.title}>{d.title}</Text>
            {dress.deal_active && dress.deal_percent !== null && (
              <View style={styles.dealBadge}>
                <Text style={styles.dealText}>-{dress.deal_percent}%</Text>
              </View>
            )}
          </View>

          {/* Boutique + city */}
          <Text style={styles.boutiqueLine}>
            {dress.boutiques?.name ?? ''}{dress.boutiques?.city ? ` · ${dress.boutiques.city}` : ''}
          </Text>

          {/* Price section */}
          <View style={styles.priceSection}>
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
          </View>

          {/* CTA buttons — kept right under the price so Try On is visible without scrolling */}
          <View style={styles.ctaRow}>
            <TouchableOpacity testID="dress-tryon-button" style={styles.ctaSecondary} onPress={handleTryOn} activeOpacity={0.85}>
              <Ionicons name="sparkles-outline" size={18} color={colors.accent} />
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

          {/* Everything below is secondary detail */}
          {d.subtitle ? <Text style={styles.subtitle}>{d.subtitle}</Text> : null}

          {/* Info chips: SKU, availability, condition */}
          <View style={styles.infoChips}>
            {renderInfoChip(t('dress_detail.sku'), dress.sku)}
            {renderInfoChip(t('dress_detail.availability'), d.availability)}
            {renderInfoChip(t('dress_detail.condition'), d.condition)}
            {renderInfoChip(t('dress_detail.silhouette'), d.silhouette)}
            {renderInfoChip(t('dress_detail.designer'), d.designer)}
          </View>

          {/* Color */}
          {(d.color_name || d.color_code) ? (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.colour')}</Text>
              <View style={styles.colorRow}>
                {d.color_code ? (
                  <View style={[styles.colorSwatch, { backgroundColor: d.color_code }]} />
                ) : null}
                {d.color_name ? <Text style={styles.colorName}>{d.color_name}</Text> : null}
              </View>
            </View>
          ) : null}

          {/* Sizes */}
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

          {/* Style tags */}
          {d.style_tags && d.style_tags.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.style_tags')}</Text>
              <View style={styles.chipRow}>
                {d.style_tags.map((tag) => (
                  <View key={tag} style={styles.tagChip}>
                    <Text style={styles.chipText}>{tag}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Fabric */}
          {d.fabric && d.fabric.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.fabric')}</Text>
              <Text style={styles.bodyText}>{d.fabric.join(', ')}</Text>
            </View>
          )}

          {/* Long description */}
          {d.long_description ? (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.about')}</Text>
              <Text style={styles.description}>{d.long_description}</Text>
            </View>
          ) : null}

          {/* Additional services */}
          {d.additional_services && d.additional_services.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.additional_services')}</Text>
              <View style={styles.chipRow}>
                {d.additional_services.map((svc) => (
                  <View key={svc} style={styles.tagChip}>
                    <Text style={styles.chipText}>{svc}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Social share row */}
          <View style={styles.shareRow}>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="logo-tiktok" size={22} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="logo-instagram" size={22} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="share-social-outline" size={22} color={colors.text} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareIcon} onPress={handleShare} activeOpacity={0.7}>
              <Ionicons name="logo-facebook" size={22} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Better Together — boutique services */}
          {boutique && (boutique.services ?? []).length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.better_together')}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.serviceList}>
                {(boutique.services ?? []).map((svc) => (
                  <View key={svc.id} style={styles.serviceCard}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={colors.accent} />
                    <Text style={styles.serviceText}>{svc.name}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Similar Styles */}
          {similar.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.label}>{t('dress_detail.similar_styles')}</Text>
              <View style={styles.similarGrid}>
                {similar.slice(0, 6).map((item) => {
                  const coverPath = item.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
                  const imgUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.similarCard}
                      onPress={() => navigation.navigate('DressDetailScreen', { boutiqueDressId: item.id })}
                      activeOpacity={0.85}
                    >
                      {imgUri ? (
                        <Image source={{ uri: imgUri }} style={styles.similarImage} resizeMode="cover" />
                      ) : (
                        <View style={styles.similarPlaceholder} />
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
      </ScrollView>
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

  // Carousel
  carouselContainer: {
    position: 'relative',
    width: CAROUSEL_W,
    height: CAROUSEL_HEIGHT,
  },
  carousel: {
    width: CAROUSEL_W,
    height: CAROUSEL_HEIGHT,
  },
  carouselPage: {
    width: CAROUSEL_W,
    height: CAROUSEL_HEIGHT,
  },
  carouselImage: {
    width: CAROUSEL_W,
    height: CAROUSEL_HEIGHT,
  },
  imagePlaceholder: {
    width: CAROUSEL_W,
    height: CAROUSEL_HEIGHT,
    backgroundColor: colors.surfaceMuted,
  },
  backButton: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 40,
    height: 40,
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
  dotsContainer: {
    position: 'absolute',
    bottom: 14,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  dotActive: { backgroundColor: colors.accent },
  dotInactive: { backgroundColor: 'rgba(255,255,255,0.6)' },

  // Modal
  modalContainer: { flex: 1, backgroundColor: colors.black },
  modalScroll: { flex: 1 },
  modalPage: {
    width: SCREEN_W,
    height: SCREEN_H,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalImage: { width: SCREEN_W, height: SCREEN_H },
  modalClose: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 16,
  },

  // Detail
  details: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 4,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontFamily: fonts.serif700,
    color: colors.text,
  },
  dealBadge: {
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 4,
  },
  dealText: {
    color: colors.white,
    fontSize: 12,
    fontFamily: fonts.sans700,
  },
  boutiqueLine: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 12,
  },

  // Prices
  priceSection: { marginTop: 6, marginBottom: 12 },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  salePrice: {
    fontSize: 20,
    fontFamily: fonts.serif700,
    color: colors.accent,
  },
  rentalPrice: {
    fontSize: 16,
    fontFamily: fonts.sans600,
    color: colors.success,
  },
  strikePrice: {
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.textFaint,
    textDecorationLine: 'line-through',
  },
  priceTag: {
    fontFamily: fonts.sans400,
    fontSize: 12,
    color: colors.textMuted,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.pill,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  priceRange: {
    fontFamily: fonts.sans400,
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 4,
  },

  // Info chips
  infoChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  infoChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  infoChipLabel: {
    fontSize: 10,
    color: colors.textMuted,
    fontFamily: fonts.sans600,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoChipValue: {
    fontSize: 13,
    color: colors.text,
    fontFamily: fonts.sans500,
    marginTop: 2,
  },

  // Sections
  section: { marginBottom: 20 },
  label: {
    fontSize: 12,
    fontFamily: fonts.sans600,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  colorRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  colorSwatch: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  colorName: { fontFamily: fonts.sans400, fontSize: 14, color: colors.text },

  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: colors.surface,
  },
  tagChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: { fontSize: 13, color: colors.text, fontFamily: fonts.sans500 },

  bodyText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted },
  description: { fontFamily: fonts.sans400, fontSize: 14, color: colors.textMuted, lineHeight: 21 },

  // Share row
  shareRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    marginBottom: 16,
  },
  shareIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // CTA buttons
  ctaRow: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  ctaSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 12,
  },
  ctaSecondaryText: { fontSize: 14, fontFamily: fonts.sans600, color: colors.accent },
  ctaPrimary: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 12,
  },
  ctaPrimaryText: { fontSize: 14, fontFamily: fonts.sans700, color: colors.white },

  // Better Together
  serviceList: { paddingBottom: 4, gap: 10 },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  serviceText: { fontSize: 13, color: colors.text, fontFamily: fonts.sans500 },

  // Similar Styles
  similarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  similarCard: {
    width: SIMILAR_CARD_W,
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
    height: SIMILAR_CARD_W * 1.3,
  },
  similarPlaceholder: {
    width: '100%',
    height: SIMILAR_CARD_W * 1.3,
    backgroundColor: colors.surfaceMuted,
  },
  similarInfo: { padding: 10 },
  similarTitle: { fontSize: 13, fontFamily: fonts.sans600, color: colors.text, marginBottom: 2 },
  similarBoutique: { fontFamily: fonts.sans400, fontSize: 11, color: colors.textMuted, marginBottom: 3 },
  similarPrice: { fontSize: 13, fontFamily: fonts.sans700, color: colors.accent },

  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center' },
});
