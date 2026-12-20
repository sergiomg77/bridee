import React, { useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Animated,
  PanResponder,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import type { BoutiqueDress } from '../../types/dress';
import { getStorageUrl } from '../../utils/image';
import { formatPrice } from '../../utils/currency';
import { t } from '../../i18n';
import { colors, fonts, radii } from '../../theme';

interface DressCardProps {
  dress: BoutiqueDress;
  onLike: () => void;
  onSkip: () => void;
  onPress: () => void;
  // Card size, from DiscoverScreen (fits the space left on wide web screens)
  width: number;
  height: number;
}

const SWIPE_THRESHOLD = 120;

export default function DressCard({ dress, onLike, onSkip, onPress, width, height }: DressCardProps) {
  const { width: SCREEN_WIDTH } = useWindowDimensions();
  const translateX = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(0)).current;

  const rotate = translateX.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-12deg', '0deg', '12deg'],
    extrapolate: 'clamp',
  });

  const likeOpacity = translateX.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const skipOpacity = translateX.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  function swipeOffRight() {
    Animated.timing(translateX, {
      toValue: SCREEN_WIDTH * 1.5,
      duration: 250,
      useNativeDriver: false,
    }).start(onLike);
  }

  function swipeOffLeft() {
    Animated.timing(translateX, {
      toValue: -SCREEN_WIDTH * 1.5,
      duration: 250,
      useNativeDriver: false,
    }).start(onSkip);
  }

  function resetPosition() {
    Animated.parallel([
      Animated.spring(translateX, { toValue: 0, useNativeDriver: false }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: false }),
    ]).start();
  }

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderMove: Animated.event(
        [null, { dx: translateX, dy: translateY }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_, g) => {
        const isTap = Math.abs(g.dx) < 5 && Math.abs(g.dy) < 5;
        if (isTap) {
          onPress();
          return;
        }
        if (g.dx > SWIPE_THRESHOLD) {
          swipeOffRight();
        } else if (g.dx < -SWIPE_THRESHOLD) {
          swipeOffLeft();
        } else {
          resetPosition();
        }
      },
    })
  ).current;

  const coverPath = dress.dresses?.dress_photos?.find((p) => p.sort_order === 0)?.path ?? null;
  const imageUri = coverPath ? getStorageUrl('dress-photos', coverPath, 'large') : null;
  const priceDisplay = dress.price_sale !== null
    ? formatPrice(dress.price_sale, dress.price_currency)
    : null;

  return (
    <Animated.View
      testID="dress-card"
      style={[styles.card, { width, height, transform: [{ translateX }, { translateY }, { rotate }] }]}
      {...panResponder.panHandlers}
    >
      <Animated.View style={[styles.swipeLabel, styles.swipeLabelLike, { opacity: likeOpacity }]}>
        <Text style={styles.swipeLabelText}>{t('discover.like')}</Text>
      </Animated.View>
      <Animated.View style={[styles.swipeLabel, styles.swipeLabelSkip, { opacity: skipOpacity }]}>
        <Text style={styles.swipeLabelText}>{t('discover.skip')}</Text>
      </Animated.View>

      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} resizeMode="cover" />
      ) : (
        <View style={styles.imagePlaceholder} />
      )}

      <LinearGradient
        colors={['transparent', 'rgba(58,46,43,0.75)']}
        style={styles.gradient}
      >
        <Text style={styles.title}>{dress.dresses?.title}</Text>
        {dress.dresses?.subtitle ? (
          <Text style={styles.subtitle}>{dress.dresses.subtitle}</Text>
        ) : null}
        {priceDisplay !== null && (
          <Text style={styles.price}>{t('common.from')} {priceDisplay}</Text>
        )}
      </LinearGradient>

      <View style={styles.actions}>
        <TouchableOpacity testID="dress-skip" style={[styles.actionButton, styles.skipButton]} onPress={swipeOffLeft} activeOpacity={0.8}>
          <Text style={styles.skipIcon}>✕</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="dress-like" style={[styles.actionButton, styles.likeButton]} onPress={swipeOffRight} activeOpacity={0.8}>
          <Text style={styles.likeIcon}>♥</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.surfaceMuted,
    alignSelf: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.surfaceMuted,
    position: 'absolute',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 80,
    paddingTop: 60,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.serif700,
    color: colors.white,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: fonts.sans400,
    fontSize: 15,
    color: 'rgba(255,255,255,0.85)',
    marginBottom: 6,
  },
  price: {
    fontSize: 14,
    color: colors.accent,
    fontFamily: fonts.sans600,
  },
  swipeLabel: {
    position: 'absolute',
    top: 48,
    zIndex: 10,
    borderWidth: 3,
    borderRadius: radii.card,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  swipeLabelLike: {
    left: 20,
    borderColor: colors.accent,
  },
  swipeLabelSkip: {
    right: 20,
    borderColor: colors.error,
  },
  swipeLabelText: {
    fontSize: 18,
    fontFamily: fonts.sans700,
    color: colors.white,
    letterSpacing: 2,
  },
  actions: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
  },
  actionButton: {
    width: 60,
    height: 60,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  skipButton: {
    backgroundColor: colors.surface,
  },
  likeButton: {
    backgroundColor: colors.accent,
  },
  skipIcon: {
    fontSize: 22,
    color: colors.error,
    fontFamily: fonts.serif700,
  },
  likeIcon: {
    fontFamily: fonts.serif600,
    fontSize: 24,
    color: colors.white,
  },
});
