import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { getBoutique, getBoutiqueCollection, getBoutiqueReviews, saveBoutique, unsaveBoutique } from '../../services/boutique/boutiqueService';
import { startConversation } from '../../services/conversation/conversationService';
import { getStorageUrl } from '../../utils/image';
import { formatPrice } from '../../utils/currency';
import { navigationRef } from '../../navigation/navigationRef';
import { API } from '../../constants/api';
import { t } from '../../i18n';
import logger from '../../lib/logger';
import type { Boutique, BoutiqueReview } from '../../types/boutique';
import { useGuest } from '../../guest/GuestContext';
import { usePageTitle } from '../../guest/usePageTitle';
import type { BoutiqueDress } from '../../types/dress';
import { colors, fonts, radii, useResponsive, gridLayout } from '../../theme';

type Tab = 'collection' | 'about' | 'reviews';

type Props = {
  navigation: {
    goBack(): void;
    canGoBack(): boolean;
    navigate(screen: 'DressDetailScreen', params: { boutiqueDressId: string }): void;
    navigate(screen: 'BookAppointmentScreen', params: { boutiqueId: string; boutiqueDressId?: string }): void;
  };
  route: { params: { boutiqueId: string } };
};

// Cover photo height cap on wide web screens
const WEB_COVER_MAX_H = 360;

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function BoutiqueProfileScreen({ route, navigation }: Props) {
  const { boutiqueId } = route.params;

  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const [collection, setCollection] = useState<BoutiqueDress[]>([]);
  const [reviews, setReviews] = useState<BoutiqueReview[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('collection');
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [savingState, setSavingState] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const { isTablet, wideMaxWidth } = useResponsive();
  const COVER_H = Math.min(wideMaxWidth * 0.55, isTablet ? WEB_COVER_MAX_H : Infinity);
  // Two columns on phones; more on wide web screens
  const dressGrid = gridLayout(wideMaxWidth, { minCard: 170, maxColumns: isTablet ? 5 : 2, gap: 12 });
  const dressImageSize = { width: dressGrid.cardWidth, height: dressGrid.cardWidth * 1.3 };
  const containerStyle = [styles.container, isTablet && { maxWidth: wideMaxWidth }];
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { isGuest, promptSignUp, completedAction } = useGuest();

  usePageTitle(boutique ? `${boutique.name} | Bridee` : null);

  // Guests get the profile without contact details, so it loads again after sign-up
  useEffect(() => {
    load();
  }, [isGuest]);

  // Saved on the guest's behalf right after she signed up
  useEffect(() => {
    if (completedAction?.type === 'save_boutique' && completedAction.id === boutiqueId) setIsSaved(true);
  }, [completedAction, boutiqueId]);

  async function load() {
    setLoading(true);
    setErrorMessage(null);

    const [boutiqueResult, collectionResult, reviewsResult] = await Promise.all([
      getBoutique(boutiqueId),
      getBoutiqueCollection(boutiqueId),
      getBoutiqueReviews(boutiqueId),
    ]);

    if (boutiqueResult.error || !boutiqueResult.data) {
      logger.error('BoutiqueProfileScreen: getBoutique failed', { error: boutiqueResult.error });
      setErrorMessage(boutiqueResult.error ?? t('common.error'));
      setLoading(false);
      return;
    }

    setBoutique(boutiqueResult.data);
    setCollection(collectionResult.data ?? []);
    setReviews(reviewsResult.data ?? []);
    setLoading(false);
  }

  async function handleChat() {
    if (startingChat) return;
    if (isGuest) {
      promptSignUp('contact');
      return;
    }
    setStartingChat(true);
    const { data, error } = await startConversation({ participant_type: 'boutique', participant_id: boutiqueId });
    setStartingChat(false);
    if (error || !data) {
      logger.error('BoutiqueProfileScreen: startConversation failed', { error });
      return;
    }
    if (navigationRef.isReady()) {
      navigationRef.navigate('MessagesStack', {
        screen: 'ConversationScreen',
        params: { conversationId: data.id, participantName: data.participant_name },
      });
    }
  }

  // Boutiques send this link to customers on other platforms (e.g. Instagram DMs).
  // It opens a public web page for the boutique that leads to the app.
  async function handleShare() {
    if (!boutique) return;
    const url = API.share.boutique(boutique.slug || boutique.id);
    try {
      await Share.share({
        // Link inside the message only: passing url too makes iOS share it twice
        message: t('boutique.share_message').replace('{{name}}', boutique.name).replace('{{url}}', url),
      });
    } catch (err) {
      logger.error('BoutiqueProfileScreen: share failed', { error: err });
    }
  }

  async function handleSaveToggle() {
    if (!boutique || savingState) return;
    if (isGuest) {
      promptSignUp('save', { type: 'save_boutique', id: boutiqueId });
      return;
    }
    setSavingState(true);
    if (isSaved) {
      await unsaveBoutique(boutiqueId);
      setIsSaved(false);
    } else {
      await saveBoutique(boutiqueId);
      setIsSaved(true);
    }
    setSavingState(false);
  }

  function renderStars(rating: number) {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Ionicons
          key={i}
          name={i <= Math.round(rating) ? 'star' : 'star-outline'}
          size={12}
          color={colors.warning}
        />
      );
    }
    return <View style={styles.starsRow}>{stars}</View>;
  }

  function renderCollectionTab() {
    if (collection.length === 0) {
      return (
        <View style={styles.tabEmpty}>
          <Text style={styles.tabEmptyText}>{t('boutique.no_dresses')}</Text>
        </View>
      );
    }
    return (
      <View style={styles.dressGrid}>
        {collection.map((item) => {
          const coverPath = item.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
          const imgUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'card') : null;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.dressCard, { width: dressGrid.cardWidth }]}
              onPress={() => navigation.navigate('DressDetailScreen', { boutiqueDressId: item.id })}
              activeOpacity={0.85}
            >
              {imgUri ? (
                <Image source={{ uri: imgUri }} style={dressImageSize} resizeMode="cover" />
              ) : (
                <View style={[styles.dressImagePlaceholder, dressImageSize]} />
              )}
              <View style={styles.dressInfo}>
                <Text style={styles.dressTitle} numberOfLines={1}>{item.dresses?.title}</Text>
                {item.price_sale !== null && (
                  <Text style={styles.dressPrice}>
                    {formatPrice(item.price_sale, item.price_currency)}
                  </Text>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  }

  function renderAboutTab() {
    if (!boutique) return null;
    return (
      <View style={styles.aboutSection}>
        {boutique.about ? (
          <View style={styles.aboutBlock}>
            <Text style={styles.aboutBody}>{boutique.about}</Text>
          </View>
        ) : null}

        {boutique.address || boutique.city ? (
          <View style={styles.aboutRow}>
            <Ionicons name="location-outline" size={16} color={colors.accent} />
            <Text style={styles.aboutText}>
              {[boutique.address, boutique.city, boutique.country].filter(Boolean).join(', ')}
            </Text>
          </View>
        ) : null}

        {isGuest ? (
          <TouchableOpacity
            testID="boutique-contact-gate"
            style={styles.aboutRow}
            onPress={() => promptSignUp('contact')}
            activeOpacity={0.7}
          >
            <Ionicons name="call-outline" size={16} color={colors.accent} />
            <Text style={[styles.aboutText, styles.contactGate]}>{t('guest.see_contact')}</Text>
          </TouchableOpacity>
        ) : null}

        {boutique.phone ? (
          <View style={styles.aboutRow}>
            <Ionicons name="call-outline" size={16} color={colors.accent} />
            <Text style={styles.aboutText}>{boutique.phone}</Text>
          </View>
        ) : null}

        {boutique.email ? (
          <View style={styles.aboutRow}>
            <Ionicons name="mail-outline" size={16} color={colors.accent} />
            <Text style={styles.aboutText}>{boutique.email}</Text>
          </View>
        ) : null}

        {boutique.website ? (
          <View style={styles.aboutRow}>
            <Ionicons name="globe-outline" size={16} color={colors.accent} />
            <Text style={styles.aboutText}>{boutique.website}</Text>
          </View>
        ) : null}

        {/* Social links */}
        <View style={styles.socialRow}>
          {boutique.instagram ? (
            <View style={styles.socialChip}>
              <Ionicons name="logo-instagram" size={16} color={colors.accent} />
              <Text style={styles.socialText}>{boutique.instagram}</Text>
            </View>
          ) : null}
          {boutique.facebook ? (
            <View style={styles.socialChip}>
              <Ionicons name="logo-facebook" size={16} color="#3B5998" />
              <Text style={styles.socialText}>{boutique.facebook}</Text>
            </View>
          ) : null}
          {boutique.tiktok ? (
            <View style={styles.socialChip}>
              <Ionicons name="logo-tiktok" size={16} color={colors.text} />
              <Text style={styles.socialText}>{boutique.tiktok}</Text>
            </View>
          ) : null}
        </View>

        {/* Opening hours */}
        {(boutique.opening_hours ?? []).length > 0 ? (
          <View style={styles.hoursBlock}>
            <Text style={styles.hoursTitle}>{t('boutique.opening_hours')}</Text>
            {(boutique.opening_hours ?? [])
              .sort((a, b) => a.day_of_week - b.day_of_week)
              .map((h) => (
                <View key={h.id} style={styles.hoursRow}>
                  <Text style={styles.dayText}>{DAY_NAMES[h.day_of_week]}</Text>
                  <Text style={styles.timeText}>
                    {h.is_closed
                      ? t('boutique.closed')
                      : h.open_time && h.close_time
                      ? `${h.open_time} – ${h.close_time}`
                      : t('boutique.no_hours')}
                  </Text>
                </View>
              ))}
          </View>
        ) : null}

        {/* Services */}
        {(boutique.services ?? []).length > 0 ? (
          <View style={styles.servicesBlock}>
            <Text style={styles.hoursTitle}>{t('boutique.services')}</Text>
            {(boutique.services ?? []).map((s) => (
              <View key={s.id} style={styles.serviceRow}>
                <Ionicons name="checkmark-circle-outline" size={16} color={colors.accent} />
                <Text style={styles.serviceText}>{s.name}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    );
  }

  function renderReviewsTab() {
    if (reviews.length === 0) {
      return (
        <View style={styles.tabEmpty}>
          <Text style={styles.tabEmptyText}>{t('boutique.no_reviews')}</Text>
        </View>
      );
    }
    return (
      <View style={styles.reviewsList}>
        {reviews.map((r) => (
          <View key={r.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              {renderStars(r.rating)}
              <Text style={styles.reviewDate}>
                {new Date(r.created_at).toLocaleDateString()}
              </Text>
            </View>
            {r.review_text ? (
              <Text style={styles.reviewText}>{r.review_text}</Text>
            ) : null}
            {r.reviewer_role ? (
              <Text style={styles.reviewRole}>{r.reviewer_role}</Text>
            ) : null}
          </View>
        ))}
      </View>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={containerStyle}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('boutique.profile_title')}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (errorMessage || !boutique) {
    return (
      <SafeAreaView style={containerStyle}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('boutique.profile_title')}</Text>
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage ?? t('common.error')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const coverPhoto = (boutique.cover_photos ?? []).sort((a, b) => a.sort_order - b.sort_order)[0];
  const coverUri = coverPhoto ? getStorageUrl('dress-photos', coverPhoto.path, 'large') : null;
  const logoUri = boutique.logo_path ? getStorageUrl('boutique-logos', boutique.logo_path, 'thumb') : null;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'collection', label: t('boutique.collection') },
    { key: 'about', label: t('boutique.about') },
    { key: 'reviews', label: t('boutique.reviews') },
  ];

  return (
    <SafeAreaView style={containerStyle}>
      {navigation.canGoBack() && (
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7} style={styles.backButton}>
            <Ionicons name="chevron-back" size={28} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{boutique.name}</Text>
          <View style={styles.headerSpacer} />
        </View>
      )}
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[1]}>
        {/* Cover + identity */}
        <View>
          {/* Cover photo — omitted when boutique has no cover photos */}
          {coverUri ? (
            <Image source={{ uri: coverUri }} style={[styles.coverImage, { height: COVER_H }]} resizeMode="cover" />
          ) : (boutique.cover_photos ?? []).length === 0 ? null : (
            <View style={[styles.coverPlaceholder, { height: COVER_H }]} />
          )}

          {/* Identity row */}
          <View style={styles.identityRow}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={styles.logo} resizeMode="cover" />
            ) : (
              <View style={styles.logoPlaceholder}>
                <Ionicons name="storefront-outline" size={24} color={colors.accent} />
              </View>
            )}
            <View style={styles.identityInfo}>
              <Text style={styles.boutiqueName}>{boutique.name}</Text>
              {boutique.city ? (
                <Text style={styles.boutiqueCity}>{boutique.city}</Text>
              ) : null}
              {boutique.specialty_tags && boutique.specialty_tags.length > 0 ? (
                <Text style={styles.specialtyTags} numberOfLines={1}>
                  {boutique.specialty_tags.join(' · ')}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity
              testID="boutique-share"
              accessibilityLabel={t('boutique.share')}
              style={[styles.saveButton, styles.shareButton]}
              onPress={handleShare}
              activeOpacity={0.8}
            >
              <Ionicons name="share-outline" size={20} color={colors.accent} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveButton, isSaved && styles.saveButtonActive]}
              onPress={handleSaveToggle}
              disabled={savingState}
              activeOpacity={0.8}
            >
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={20}
                color={isSaved ? colors.white : colors.accent}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab bar (sticky) */}
        <View style={styles.tabBar}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabItem, activeTab === tab.key && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.tabLabel, activeTab === tab.key && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Tab content */}
        <View style={styles.tabContent}>
          {activeTab === 'collection' && renderCollectionTab()}
          {activeTab === 'about' && renderAboutTab()}
          {activeTab === 'reviews' && renderReviewsTab()}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Footer CTAs */}
      <View style={styles.footer}>
        <View style={styles.footerRow}>
          <TouchableOpacity
            style={styles.chatButton}
            onPress={handleChat}
            disabled={startingChat}
            activeOpacity={0.85}
          >
            {startingChat ? (
              <ActivityIndicator size="small" color={colors.accent} />
            ) : (
              <>
                <Ionicons name="chatbubble-outline" size={18} color={colors.accent} />
                <Text style={styles.chatButtonText}>{t('messages.chat')}</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bookButton}
            onPress={() => navigation.navigate('BookAppointmentScreen', { boutiqueId })}
            activeOpacity={0.85}
          >
            <Ionicons name="calendar-outline" size={18} color={colors.white} />
            <Text style={styles.bookButtonText}>{t('boutique.book_appointment')}</Text>
          </TouchableOpacity>
        </View>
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
  errorText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.error, textAlign: 'center' },

  // Cover
  coverImage: { width: '100%' },
  coverPlaceholder: { width: '100%', backgroundColor: colors.surfaceMuted },
  coverHeaderBar: { width: '100%', height: 56, backgroundColor: colors.canvas },

  // Identity row
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: colors.surface,
    gap: 12,
  },
  logo: { width: 52, height: 52, borderRadius: 26 },
  logoPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityInfo: { flex: 1 },
  boutiqueName: { fontSize: 17, fontFamily: fonts.sans700, color: colors.text },
  boutiqueCity: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted, marginTop: 1 },
  specialtyTags: { fontSize: 11, color: colors.accent, marginTop: 3, fontFamily: fonts.sans500 },
  shareButton: { marginRight: 8 },
  saveButton: {
    width: 40,
    height: 40,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonActive: { backgroundColor: colors.accent, borderColor: colors.accent },

  // Tab bar
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: { borderBottomColor: colors.accent },
  tabLabel: { fontSize: 13, fontFamily: fonts.sans500, color: colors.textMuted },
  tabLabelActive: { color: colors.accent, fontFamily: fonts.sans700 },

  tabContent: { paddingVertical: 16 },
  tabEmpty: { alignItems: 'center', padding: 40 },
  tabEmptyText: { fontFamily: fonts.sans400, fontSize: 15, color: colors.textMuted },

  // Collection
  dressGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 12,
  },
  dressCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    overflow: 'hidden',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  dressImagePlaceholder: { backgroundColor: colors.surfaceMuted },
  dressInfo: { padding: 10 },
  dressTitle: { fontSize: 13, fontFamily: fonts.sans600, color: colors.text },
  dressPrice: { fontSize: 12, fontFamily: fonts.sans700, color: colors.accent, marginTop: 3 },

  // About
  aboutSection: { paddingHorizontal: 20, gap: 16 },
  aboutBlock: { marginBottom: 8 },
  aboutBody: { fontFamily: fonts.sans400, fontSize: 15, color: colors.textMuted, lineHeight: 24 },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  aboutText: { flex: 1, fontFamily: fonts.sans400, fontSize: 14, color: colors.text, lineHeight: 22 },
  contactGate: { fontFamily: fonts.sans600, color: colors.accentPressed },
  socialRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  socialChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  socialText: { fontFamily: fonts.sans400, fontSize: 12, color: colors.text },

  hoursBlock: { marginTop: 8 },
  hoursTitle: {
    fontSize: 12,
    fontFamily: fonts.sans700,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
  hoursRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 },
  dayText: { fontSize: 13, fontFamily: fonts.sans600, color: colors.text, width: 40 },
  timeText: { fontFamily: fonts.sans400, fontSize: 13, color: colors.textMuted },

  servicesBlock: { marginTop: 8 },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  serviceText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.text },

  // Reviews
  reviewsList: { paddingHorizontal: 16, gap: 12 },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    padding: 16,
    gap: 8,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  starsRow: { flexDirection: 'row', gap: 2 },
  reviewDate: { fontFamily: fonts.sans400, fontSize: 11, color: colors.textFaint },
  reviewText: { fontFamily: fonts.sans400, fontSize: 14, color: colors.text, lineHeight: 22 },
  reviewRole: { fontSize: 12, color: colors.accent, fontFamily: fonts.sans500 },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  footerRow: { flexDirection: 'row', gap: 12 },
  chatButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 14,
    minHeight: 52,
  },
  chatButtonText: { fontSize: 15, fontFamily: fonts.sans600, color: colors.accent },
  bookButton: {
    flex: 2,
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bookButtonText: { fontSize: 15, fontFamily: fonts.sans700, color: colors.white },
});
