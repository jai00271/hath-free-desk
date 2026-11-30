import { Platform, type TextStyle } from 'react-native';

// Station Board palette. Yellow is reserved for the one next action: the board,
// the talk button and Confirm. Slate is the logo's own background and carries the
// app bar, the ink and the dark buttons. The logo's gold stays inside the logo.
const PALETTE = {
  boardYellow: '#FFC20E',
  slate: '#1F2E34',
  ground: '#EDEFF2',
  surface: '#FFFFFF',
  signalRed: '#BE1E17',
  signalGreen: '#0A7438',
  memoryBlue: '#0B4EA2',
  memoryBlueSoft: '#E4ECF8',
  mutedText: '#4A4F57',
  hairline: '#D3D7DD',
} as const;

export const COLORS = {
  ...PALETTE,
  onSlateMuted: '#C9D3D7',
  onSlateRed: '#FF9A90',
  banterText: '#5F656D',

  // Older key names, kept as aliases onto the board tokens.
  brandGlass: 'rgba(255, 255, 255, 0.14)',

  webBackdrop: '#DCE3EA',
  bg: PALETTE.ground,
  surfaceSubtle: '#F5F6F8',
  surfaceTrack: '#E4E6EA',

  ink: PALETTE.slate,
  inkSecondary: PALETTE.mutedText,
  inkMuted: PALETTE.mutedText,
  hairlineStrong: '#C9CDD3',

  primary: PALETTE.slate,
  primarySoft: '#F1F2F4',
  primaryTextOnDark: '#FFFFFF',

  success: PALETTE.signalGreen,
  successDark: PALETTE.signalGreen,
  successSoft: '#E9F5EE',
  successBorder: '#BFE0CB',
  whatsappBubble: '#E8F7EA',
  whatsappBubbleBorder: '#CBE7CF',

  danger: PALETTE.signalRed,
  dangerDark: '#8F1611',
  dangerSoft: '#FBEAE9',
  dangerBorder: '#EFC3C0',

  warning: '#5A4300',
  warningSoft: '#FFF4D6',
  warningBorder: '#E2B23A',
} as const;

/** Below this width (360dp Android phones) the logo, shop name and talk label step down. */
export const NARROW_WIDTH = 380;

export const SIZES = {
  minTarget: 56,
  ptt: 72,
  pttHeight: 72,
  boardEdge: 3,
  radiusSm: 7,
  radius: 7,
  radiusLg: 18,
  radiusPill: 7,
  padSm: 8,
  padMd: 12,
  padLg: 18,
} as const;

export const TYPE = {
  label: 16,
  body: 20,
  title: 22,
  figure: 32,
  figureLarge: 48,

  storeTitle: 21,
  heading: 21,
  bodyLarge: 22,
  amount: 24,
  badge: 16,
} as const;

// Static instances of Anek (assets/fonts), keyed by the family name used in styles.
export const FONT_ASSETS = {
  AnekRegular: require('../../assets/fonts/AnekLatin-Regular.ttf'),
  AnekSemiBold: require('../../assets/fonts/AnekLatin-SemiBold.ttf'),
  AnekBold: require('../../assets/fonts/AnekLatin-Bold.ttf'),
  AnekHeavy: require('../../assets/fonts/AnekLatin-Heavy.ttf'),
  AnekCondensed: require('../../assets/fonts/AnekLatin-Condensed.ttf'),
  AnekWide: require('../../assets/fonts/AnekLatin-Wide.ttf'),
  AnekHindi: require('../../assets/fonts/AnekDevanagari-Bold.ttf'),
};

// fontWeight stays alongside the family so the system fallback keeps its hierarchy.
function face(family: keyof typeof FONT_ASSETS, fontWeight: TextStyle['fontWeight']): TextStyle {
  return {
    fontFamily: Platform.OS === 'web' ? `${family}, system-ui, sans-serif` : family,
    fontWeight,
  };
}

export const FONT = {
  regular: face('AnekRegular', '500'),
  semi: face('AnekSemiBold', '600'),
  bold: face('AnekBold', '700'),
  heavy: face('AnekHeavy', '800'),
  condensed: face('AnekCondensed', '700'),
  wide: face('AnekWide', '700'),
  hindi: face('AnekHindi', '700'),
};

// The board design is flat; only the centred web shell casts a shadow.
export const SHADOWS = {
  card: {},
  floating: Platform.select({
    web: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
    default: {},
  }),
  cta: {},
} as const;
