// Font family names as registered by useFonts in App.tsx.
// Custom fonts carry their own weight, so styles set fontFamily instead of fontWeight.

export const fonts = {
  serif500: 'PlayfairDisplay_500Medium',
  serif600: 'PlayfairDisplay_600SemiBold',
  serif700: 'PlayfairDisplay_700Bold',
  sans400: 'PlusJakartaSans_400Regular',
  sans500: 'PlusJakartaSans_500Medium',
  sans600: 'PlusJakartaSans_600SemiBold',
  sans700: 'PlusJakartaSans_700Bold',
} as const;

export const type = {
  pageTitle: { fontFamily: fonts.serif600, fontSize: 30, letterSpacing: -0.75 },
  heroTitle: { fontFamily: fonts.serif600, fontSize: 26, lineHeight: 30 },
  sectionHeading: { fontFamily: fonts.serif600, fontSize: 22 },
  cardTitle: { fontFamily: fonts.sans600, fontSize: 14 },
  body: { fontFamily: fonts.sans400, fontSize: 14, lineHeight: 21 },
  eyebrow: { fontFamily: fonts.sans600, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase' as const },
  price: { fontFamily: fonts.sans700, fontSize: 16 },
  micro: { fontFamily: fonts.sans600, fontSize: 10 },
} as const;
