import type { ViewStyle } from 'react-native';

import { colors } from './colors';

export const radii = {
  pill: 9999,
  sheet: 32,
  hero: 20,
  listCard: 18,
  card: 16,
  thumb: 14,
} as const;

export const shadows: Record<'card' | 'floating' | 'button', ViewStyle> = {
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  floating: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 8,
  },
  button: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 2,
  },
};
