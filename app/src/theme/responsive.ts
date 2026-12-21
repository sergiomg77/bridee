import { Platform, useWindowDimensions } from 'react-native';

// Layout sizes for the web version. Native builds keep the phone layout exactly as before:
// every "wide" value below falls back to the phone column when Platform.OS is not 'web'.

export const PHONE_MAX_WIDTH = 430;
const WIDE_MAX_WIDTH = 1180;

// Web widths where the layout changes
export const BREAKPOINTS = {
  tablet: 768, // side navigation instead of the bottom tab bar
  desktop: 1100, // side navigation shows labels, two-column detail pages
} as const;

export const SIDEBAR_WIDTH = {
  compact: 88,
  full: 232,
} as const;

export type Responsive = {
  width: number;
  height: number;
  isWeb: boolean;
  // Web, at least tablet width: side navigation, wider browse screens
  isTablet: boolean;
  // Web, at least desktop width
  isDesktop: boolean;
  sidebarWidth: number;
  // Max width for browse screens (grids, carousels, detail pages)
  wideMaxWidth: number;
  // Max width for form-like screens (settings, chat), the phone column
  phoneMaxWidth: number;
};

export function getResponsive(width: number, height: number, isWeb: boolean): Responsive {
  const isTablet = isWeb && width >= BREAKPOINTS.tablet;
  const isDesktop = isWeb && width >= BREAKPOINTS.desktop;
  const sidebarWidth = isDesktop ? SIDEBAR_WIDTH.full : isTablet ? SIDEBAR_WIDTH.compact : 0;
  const available = width - sidebarWidth;
  return {
    width,
    height,
    isWeb,
    isTablet,
    isDesktop,
    sidebarWidth,
    wideMaxWidth: isTablet ? Math.min(available, WIDE_MAX_WIDTH) : Math.min(width, PHONE_MAX_WIDTH),
    phoneMaxWidth: Math.min(available, PHONE_MAX_WIDTH),
  };
}

export function useResponsive(): Responsive {
  const { width, height } = useWindowDimensions();
  return getResponsive(width, height, Platform.OS === 'web');
}

// How many grid columns fit in a container, and how wide each card is.
// gap and padding are in points; minCard is the smallest card width allowed.
export function gridLayout(
  containerWidth: number,
  options: { minCard: number; maxColumns: number; gap?: number; padding?: number }
): { columns: number; cardWidth: number } {
  const gap = options.gap ?? 16;
  const padding = options.padding ?? 16;
  const inner = Math.max(containerWidth - padding * 2, options.minCard);
  const columns = Math.max(
    2,
    Math.min(options.maxColumns, Math.floor((inner + gap) / (options.minCard + gap)))
  );
  const cardWidth = Math.floor((inner - gap * (columns - 1)) / columns);
  return { columns, cardWidth };
}
