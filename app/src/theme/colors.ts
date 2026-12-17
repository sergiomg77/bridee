// Editorial Lookbook palette: warm espresso + ivory neutrals with one muted accent.
// To switch the accent to Muted Burgundy, set ACCENT_THEME to 'burgundy'.

type AccentTheme = 'rose' | 'burgundy';

const ACCENT_THEME: AccentTheme = 'rose';

const ACCENTS: Record<AccentTheme, { accent: string; accentPressed: string; accentSoft: string }> = {
  rose: {
    accent: '#D8A7A7',
    accentPressed: '#C99191',
    accentSoft: 'rgba(216, 167, 167, 0.16)',
  },
  burgundy: {
    accent: '#6E2C36',
    accentPressed: '#582129',
    accentSoft: 'rgba(110, 44, 54, 0.10)',
  },
};

export const colors = {
  ...ACCENTS[ACCENT_THEME],

  // Canvas & surfaces
  canvas: '#FAF8F5',
  backdrop: '#F2ECE6',
  backdropEnd: '#E7E0D8',
  surface: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.85)',
  surfaceGlassLight: 'rgba(255, 255, 255, 0.75)',
  surfaceMuted: '#F2ECE6',

  // Text
  text: '#3A2E2B',
  textMuted: '#8C827F',
  textFaint: '#B5ACA8',
  onAccent: '#FFFFFF',

  // Lines
  border: '#E5DED8',
  borderStrong: '#E2DAD3',
  borderGlass: 'rgba(255, 255, 255, 0.70)',

  // Overlays on photos
  overlayGlass: 'rgba(255, 255, 255, 0.25)',
  overlayGlassBorder: 'rgba(255, 255, 255, 0.40)',
  scrim: 'rgba(58, 46, 43, 0.45)',

  // Shadows
  shadow: '#3A2E2B',

  // Status
  error: '#B5473F',
  errorSoft: 'rgba(181, 71, 63, 0.08)',
  errorBorder: 'rgba(181, 71, 63, 0.30)',
  successSoft: 'rgba(90, 138, 110, 0.10)',
  info: '#7A8FA6',
  success: '#5A8A6E',
  warning: '#C99A4E',
  white: '#FFFFFF',
  black: '#1E1715',
} as const;
