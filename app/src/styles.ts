import { getMaterialColors } from '@expo/ui/jetpack-compose';
import { Platform, PlatformColor, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import palette from './palette.json';

const { camouflage, seedColor: paletteSeed, ...fallback } = palette;

/** Whether screens show the camouflage pattern; set in palette.json. */
export const showCamouflage = camouflage;

/**
 * palette.json's `seedColor`: unset, Android uses the system's colours (from the wallpaper on Android 12+, Material's
 * default before); set, Android's colours derive from it instead and iOS's native controls take it as their tint.
 */
const seedColor = paletteSeed ?? undefined;

/** Android's dark Material 3 palette, read once at start; iOS has none, so it keeps palette.json's colours. */
const material = Platform.OS === 'android' ? getMaterialColors({ scheme: 'dark', seedColor }) : null;

/** The themed colours: Android's Material roles, or palette.json's (which app.config.js reads for the splash). */
const themed = material ? {
  background: material.background,
  card: material.surfaceContainer,
  accent: material.primary,
  text: material.onBackground,
  hint: material.onSurfaceVariant,
  placeholder: material.outline,
  error: material.error,
} : fallback;

/** `#rrggbb` (palette.json) or `#RRGGBBAA` (Material) with its alpha replaced. */
const withAlpha = (color: string, alpha: string) => `${color.slice(0, 7)}${alpha}`;

export const colors = {
  ...themed,
  start: '#2f80ed',
  target: '#eb5757',
  /** Start and destination pins; the same value as ROUTE_PIN_COLOR. */
  route: '#00bcd4',
  white: '#ffffff',
  scrim: 'rgba(0,0,0,0.6)',
  /** The playground's fill on the map: the accent at 15% opacity. */
  playgroundFill: withAlpha(themed.accent, '26'),
};

/**
 * The platform's type scale for the app's running text: iOS text styles, Android's Material 3 type scale.
 * Display text of the game itself (join codes, the countdown, map pins) keeps its own look.
 */
const type = Platform.select({
  ios: {
    title: { fontSize: 20, lineHeight: 25 }, // Title 3
    body: { fontSize: 17, lineHeight: 22 }, // Body
    footnote: { fontSize: 13, lineHeight: 18 }, // Footnote
    label: { fontSize: 17, lineHeight: 22, fontWeight: '600' }, // Headline
  },
  default: {
    title: { fontSize: 22, lineHeight: 28 }, // Title Large
    body: { fontSize: 16, lineHeight: 24 }, // Body Large
    footnote: { fontSize: 12, lineHeight: 16 }, // Body Small
    label: { fontSize: 14, lineHeight: 20, fontWeight: '500' }, // Label Large
  },
}) satisfies Record<string, TextStyle>;

/** Colours of running text: iOS's label colours (the app is always dark, see app.json), Android's Material roles. */
const textColors = Platform.OS === 'ios'
  ? { primary: PlatformColor('label'), secondary: PlatformColor('secondaryLabel') }
  : { primary: colors.text, secondary: colors.hint };

/** Theme of every native control's Host (see NativeHost): dark, and seeded like the colours above when a seed is set. */
export const composeTheme = { colorScheme: 'dark', seedColor } as const;

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 16, maxWidth: 680, width: '100%', alignSelf: 'center' },
  heading: { color: textColors.primary, ...type.title },
  text: { color: textColors.primary, ...type.body },
  error: { color: colors.error },
  mapContainer: { borderRadius: 16, overflow: 'hidden' },
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 20, gap: 12 },
  row: { flexDirection: 'row', gap: 12, flexWrap: "wrap" },
  /** A native button's host: shares a row with its neighbours, like the buttons in LobbyActions. */
  nativeButton: { flexGrow: 1 },
  dimmed: { opacity: 0.65 },
  secondaryButtonText: { color: colors.accent, ...type.label, textAlign: 'center' },
  code: { color: colors.accent, fontSize: 28, fontWeight: '800', letterSpacing: 4 },
  hint: { color: textColors.secondary, ...type.footnote },
  flex: { flex: 1 },
  gapSmall: { gap: 8 },
  gapTiny: { gap: 4 },
  gapMedium: { gap: 12 },
  alignEnd: { alignSelf: 'flex-end' },
  centerText: { textAlign: 'center' },
  boldText: { fontWeight: '700' },
  accentText: { color: colors.accent },
  startText: { color: colors.start },
  targetText: { color: colors.target },
  routeText: { color: colors.route },
  /** iOS: reaches past the scroll content, so the pattern also fills short screens, overscroll and wide iPads. */
  camouflage: { position: 'absolute', top: -1000, bottom: -1000, left: -400, right: -400 },
  centeredScreen: { justifyContent: 'center', padding: 20 },
  countdownScreen: { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 },
  countdown: { color: colors.accent, fontSize: 160, fontWeight: '800' },
  modalBackdrop: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', padding: 20 },
  hudZone: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-start', gap: 8 },
  jokersFooterBase: { paddingHorizontal: 20, paddingTop: 8 },
});

/** Dynamic styles: functions of props/state/insets. */
type Insets = { top: number; bottom: number; left: number; right: number };

export const dynamicStyles = {
  hudFill: (insets: Insets): ViewStyle => ({
    paddingTop: insets.top + 8,
    paddingBottom: insets.bottom + 12,
    paddingLeft: insets.left + 12,
    paddingRight: insets.right + 12,
  }),
  jokersFooter: (bottomInset: number): ViewStyle => ({ paddingBottom: Math.max(bottomInset, 16) }),
  /** Material places a FAB 16 dp from the screen's bottom and end edges, here clear of the system bars. */
  fab: (insets: Insets): ViewStyle => ({ right: insets.right + 16, bottom: insets.bottom + 16 }),
  fullscreenToggle: (insets?: Pick<Insets, 'top' | 'right'>): ViewStyle => ({
    top: (insets?.top ?? 0) + 12,
    right: (insets?.right ?? 0) + 12,
  }),
  pinHead: (color: string): ViewStyle => ({ backgroundColor: color }),
  pinTail: (color: string): ViewStyle => ({ borderTopColor: color }),
  crosshairAt: (anchor: { x: number; y: number }): ViewStyle => ({
    left: anchor.x - 12, top: anchor.y - 12, right: undefined, bottom: undefined, width: 24, height: 24,
  }),
  locate: (inset?: { right?: number; bottom?: number }): ViewStyle => ({
    right: 12 + (inset?.right ?? 0),
    bottom: 12 + (inset?.bottom ?? 0),
  }),
  /** Turns the north arrow against the map, so it keeps pointing north. */
  northArrow: (heading: number) => ({ transform: [{ rotate: `${-heading}deg` }] }),
  replayProgress: (share: number): ViewStyle => ({ width: `${share * 100}%` }),
  /** Android: the content's padding plus the navigation bar, so the last element clears it. */
  scrollBottom: (bottomInset: number): ViewStyle => ({ paddingBottom: (styles.content.padding as number) + bottomInset }),
  camouflageTiles: (width: number): ViewStyle => ({ width }),
  navigationBar: (height: number): ViewStyle => ({ position: 'absolute', left: 0, right: 0, bottom: 0, height, backgroundColor: colors.background }),
};

/** Camouflage tiles, laid out by hand. */
export const camouflageStyles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: 320, height: 320 },
});

/** Game screen overlay (HUD, info panel, pills, icon buttons). */
export const overlay = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, gap: 8 },
  hud: { backgroundColor: colors.card, borderRadius: 12, padding: 12, gap: 2, opacity: 0.95 },
  info: { backgroundColor: colors.card, borderRadius: 12, padding: 16, maxHeight: '50%', alignSelf: 'stretch', flexGrow: 0 },
  pill: { backgroundColor: colors.card, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8, minHeight: 40, justifyContent: 'center', opacity: 0.95 },
  bar: { flexDirection: 'row', gap: 8 },
  icon: { backgroundColor: colors.card, borderRadius: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: 0.95 },
});

/** The home screen's header actions: iOS's "+" and the overflow menu's button. */
export const homeHeader = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  more: { padding: 4 },
});

/** Home screen: Android's floating "New game" button, and room for it below the content. */
export const homeStyles = StyleSheet.create({
  fab: { position: 'absolute' },
  fabSpace: { height: 72 },
});

/** Joker cell picker. */
export const picker = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  rowTight: { gap: 3 },
  cell: { flex: 1, aspectRatio: 1, maxWidth: 56, minHeight: 40, borderRadius: 8, borderWidth: 1, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  cellTight: { minHeight: 32, borderRadius: 6 },
  /** A cell with a word instead of a number: shares the row's whole width instead of being square. */
  cellWide: { aspectRatio: undefined, maxWidth: undefined, minHeight: 44, paddingHorizontal: 8 },
  selected: { backgroundColor: colors.accent },
  label: { color: colors.accent, fontSize: 14, fontWeight: '700' },
  labelSmall: { fontSize: 10 },
  selectedLabel: { color: colors.background },
  list: { gap: 6 },
});

/** Playground map, markers, crosshair, locate button. */
export const mapStyles = StyleSheet.create({
  map: { height: 360, width: '100%' },
  fullscreen: { flex: 1, width: '100%' },
  square: { width: '100%', aspectRatio: 1 },
  // Marks where the grid lands when the map comes to rest.
  crosshair: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  crossH: { position: 'absolute', width: 24, height: 2, backgroundColor: colors.start },
  crossV: { position: 'absolute', width: 2, height: 24, backgroundColor: colors.start },
  locate: { position: 'absolute', right: 12, bottom: 12, alignItems: 'flex-end', gap: 6 },
  locateButton: { backgroundColor: colors.white, borderRadius: 8, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  locating: { opacity: 0.6 },
  locateError: { color: colors.white, backgroundColor: colors.target, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, fontSize: 12 },
  numberedPin: { width: 32, height: 40 },
  pinHead: { position: 'absolute', top: 0, left: 0, width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  pinTailBorder: { position: 'absolute', top: 26, left: 8, width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 14, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.white },
  pinTail: { position: 'absolute', top: 28, left: 11, width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  pinNumber: { fontSize: 14, fontWeight: '800', color: colors.white },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  dotLabel: { fontSize: 9, fontWeight: '800', color: colors.white },
  label: { fontSize: 11, color: colors.background, backgroundColor: colors.white, padding: 2, borderRadius: 3, fontWeight: '700' },
});

/**
 * FormSection, copying @expo/ui's FieldSection: on Android tiles 2 dp apart with 20 dp corners at the group's ends
 * and 4 dp between, on iOS one block with a 10 pt radius and hairline separators inset by 16 pt.
 */
export const formStyles = StyleSheet.create({
  section: { gap: 8 },
  title: Platform.select<TextStyle>({
    // Material's Title Medium, as in FieldSection; iOS's uppercase Footnote.
    android: { color: textColors.secondary, fontSize: 16, lineHeight: 24, fontWeight: '500', paddingHorizontal: 16 },
    default: { color: textColors.secondary, ...type.footnote, letterSpacing: 0.3, paddingHorizontal: 16 },
  }),
  group: Platform.select({
    android: { gap: 2 },
    default: { backgroundColor: colors.card, borderRadius: 10, overflow: 'hidden' },
  }),
  row: Platform.select({
    android: { backgroundColor: colors.card, borderRadius: 4, paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
    default: { paddingHorizontal: 16, paddingVertical: 11, gap: 8 },
  }),
  first: { borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  last: { borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 16, backgroundColor: colors.placeholder },
  footer: { color: textColors.secondary, ...type.footnote, paddingHorizontal: 16 },
});

/** Titled slider: the title and the value on one line above the native slider. */
export const sliderStyles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
});

/** The map type bottom sheet's content: the native sheet brings its own background and drag handle. */
export const mapTypeSheet = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 16 },
});

/** Fullscreen map wrapper. */
export const fullscreenStyles = StyleSheet.create({
  full: { flex: 1, backgroundColor: colors.background },
  toggle: { position: 'absolute', backgroundColor: colors.background, borderRadius: 8, width: 40, height: 40, alignItems: 'center', justifyContent: 'center', opacity: 0.92 },
  footer: { maxHeight: '50%', backgroundColor: colors.card },
  footerScroll: { flexGrow: 0 },
  footerContent: { padding: 12 },
});

/** Result replay: a tall touch area around a thin rail. */
export const replayStyles = StyleSheet.create({
  scrubber: { height: 32, justifyContent: 'center' },
  rail: { height: 6, borderRadius: 3, backgroundColor: colors.background, overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: colors.accent },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
});
