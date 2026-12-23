import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StackScreenProps } from '@react-navigation/stack';

import ScreenHeader from '../../components/shared/ScreenHeader';
import DressCard from '../../components/discover/DressCard';
import { getFeed } from '../../services/dress/dressService';
import { recordSwipe } from '../../services/swipe/swipeService';
import { STYLE_TAGS } from '../../constants/dress';
import { t, tDress } from '../../i18n';
import logger from '../../lib/logger';
import { useGuest } from '../../guest/GuestContext';
import type { BoutiqueDress } from '../../types/dress';
import type { DiscoverStackParamList } from '../../types/navigation';
import { colors, fonts, radii, useResponsive } from '../../theme';

type Props = StackScreenProps<DiscoverStackParamList, 'DiscoverScreen'>;

const PAGE_SIZE = 20;

// Largest card on wide web screens; the card keeps its 1:1.4 shape
const WEB_CARD_MAX_WIDTH = 520;
const CARD_RATIO = 1.4;

type FeedPage = { dresses: BoutiqueDress[]; replay: boolean; replayOffset: number };

export default function DiscoverScreen({ navigation }: Props) {
  const { isGuest, promptSignUp } = useGuest();
  const [dresses, setDresses] = useState<BoutiqueDress[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  // Replay: the bride has swiped every dress, so the feed starts over instead of going blank
  const [replay, setReplay] = useState(false);
  const [replayOffset, setReplayOffset] = useState(0);
  const { width: windowWidth, isWeb, isTablet, wideMaxWidth } = useResponsive();
  const [cardArea, setCardArea] = useState<{ width: number; height: number } | null>(null);

  // Phones: full width minus margins, as before. Web: also fit the card in the space under the
  // header so the like and skip buttons stay on screen.
  const cardSize = (() => {
    const areaWidth = cardArea?.width ?? Math.min(windowWidth, wideMaxWidth);
    let width = areaWidth - 32;
    if (isWeb) {
      width = Math.min(width, WEB_CARD_MAX_WIDTH);
      if (cardArea) width = Math.min(width, (cardArea.height - 56) / CARD_RATIO);
    }
    width = Math.max(width, 200);
    return { width, height: width * CARD_RATIO };
  })();

  function handleCardAreaLayout(e: LayoutChangeEvent) {
    const { width, height } = e.nativeEvent.layout;
    setCardArea((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
  }

  useEffect(() => {
    loadFeed(activeTag);
  }, [activeTag, isGuest]);

  // Next page of the feed. Unswiped dresses first; once there are none, start over with
  // every dress (replay), and loop back to the start when the replay reaches the end.
  async function fetchNextPage(
    tag: string | null,
    inReplay: boolean,
    offset: number
  ): Promise<{ page: FeedPage | null; error: string | null }> {
    const style_tags = tag ?? undefined;

    if (!inReplay) {
      const { data, error } = await getFeed({ style_tags });
      if (error) return { page: null, error };
      if (data && data.length > 0) return { page: { dresses: data, replay: false, replayOffset: 0 }, error: null };
      offset = 0;
    }

    const { data, error } = await getFeed({ style_tags, replay: true, offset });
    if (error) return { page: null, error };
    if (data && data.length > 0) return { page: { dresses: data, replay: true, replayOffset: offset }, error: null };
    if (offset === 0) return { page: { dresses: [], replay: inReplay, replayOffset: 0 }, error: null };

    // Reached the end of the replay: loop back to the first dress
    const first = await getFeed({ style_tags, replay: true, offset: 0 });
    if (first.error) return { page: null, error: first.error };
    return { page: { dresses: first.data ?? [], replay: true, replayOffset: 0 }, error: null };
  }

  function applyPage(page: FeedPage) {
    setDresses(page.dresses);
    setReplay(page.replay);
    setReplayOffset(page.replayOffset);
    setCurrentIndex(0);
    setErrorMessage(null);
  }

  // Guests have no swipes to leave out, so they page through every dress from the start (replay)
  async function loadFeed(tag: string | null) {
    setLoading(true);
    setCurrentIndex(0);
    const { page, error } = await fetchNextPage(tag, isGuest, 0);
    if (error || !page) {
      setErrorMessage(error ?? t('common.error'));
    } else {
      logger.info('DiscoverScreen: feed loaded', { count: page.dresses.length, replay: page.replay });
      applyPage(page);
    }
    setLoading(false);
  }

  // Called when the bride has swiped the last card of the current page
  async function loadMore() {
    setLoading(true);
    const nextOffset = replay ? replayOffset + Math.max(dresses.length, PAGE_SIZE) : 0;
    const { page, error } = await fetchNextPage(activeTag, replay, nextOffset);
    if (error || !page) {
      setErrorMessage(error ?? t('common.error'));
    } else {
      logger.info('DiscoverScreen: next page loaded', { count: page.dresses.length, replay: page.replay, offset: page.replayOffset });
      applyPage(page);
    }
    setLoading(false);
  }

  function advance() {
    const next = currentIndex + 1;
    if (next >= dresses.length) {
      loadMore();
      return;
    }
    setCurrentIndex(next);
  }

  async function handleLike() {
    const dress = dresses[currentIndex];
    if (!dress) return;
    if (isGuest) {
      promptSignUp('save', { type: 'like_dress', id: dress.id });
      advance();
      return;
    }
    const { error } = await recordSwipe(dress.id, 'like');
    if (error) logger.error('DiscoverScreen: like failed', { error });
    advance();
  }

  async function handleSkip() {
    const dress = dresses[currentIndex];
    if (!dress) return;
    // In replay a skip is not saved: it would overwrite an earlier like and drop the dress from Saved
    if (!replay) {
      const { error } = await recordSwipe(dress.id, 'skip');
      if (error) logger.error('DiscoverScreen: skip failed', { error });
    }
    advance();
  }

  function handleCardPress() {
    const dress = dresses[currentIndex];
    if (!dress) return;
    navigation.navigate('DressDetailScreen', { boutiqueDressId: dress.id });
  }

  const currentDress = dresses[currentIndex];
  const tags: (string | null)[] = [null, ...STYLE_TAGS];

  return (
    <SafeAreaView style={[styles.container, isTablet && { maxWidth: wideMaxWidth }]}>
      <ScreenHeader title={t('discover.title')} showSearch />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabRow}
        contentContainerStyle={styles.tabContent}
      >
        {tags.map((tag) => (
          <TouchableOpacity
            key={tag ?? '__all__'}
            style={[styles.tab, activeTag === tag && styles.tabActive]}
            onPress={() => setActiveTag(tag)}
            activeOpacity={0.75}
          >
            <Text style={[styles.tabLabel, activeTag === tag && styles.tabLabelActive]}>
              {tag ? tDress(tag) : t('discover.filter_all')}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : errorMessage ? (
        <View testID="discover-error" style={styles.centered}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadFeed(activeTag)}>
            <Text style={styles.retryText}>{t('common.try_again')}</Text>
          </TouchableOpacity>
        </View>
      ) : currentDress ? (
        // The key stops React reusing the loading view, which react-native-web would never measure
        <View key="card-area" style={styles.cardContainer} onLayout={handleCardAreaLayout}>
          {replay && !isGuest ? (
            <View testID="discover-replay-banner" style={styles.replayBanner}>
              <Text style={styles.replayText}>{t('discover.replay_banner')}</Text>
            </View>
          ) : null}
          <DressCard
            key={currentDress.id}
            dress={currentDress}
            onLike={handleLike}
            onSkip={handleSkip}
            onPress={handleCardPress}
            width={cardSize.width}
            height={cardSize.height}
          />
        </View>
      ) : (
        <View testID="discover-empty" style={styles.centered}>
          <Text style={styles.emptyTitle}>{t('discover.empty_title')}</Text>
          <Text style={styles.emptySubtitle}>
            {activeTag ? t('discover.empty_subtitle_filtered') : t('discover.empty_subtitle')}
          </Text>
        </View>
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
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  tabActive: {
    backgroundColor: colors.accent,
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
  cardContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replayBanner: {
    alignSelf: 'stretch',
    marginHorizontal: 16,
    marginBottom: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
  },
  replayText: {
    fontFamily: fonts.sans500,
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  errorText: {
    fontFamily: fonts.sans400,
    fontSize: 16,
    color: colors.error,
    textAlign: 'center',
    marginBottom: 16,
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
  emptyTitle: {
    fontSize: 22,
    fontFamily: fonts.serif700,
    color: colors.text,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
