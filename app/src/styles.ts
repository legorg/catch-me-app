import { getMaterialColors } from '@expo/ui/jetpack-compose';
import { Platform, PlatformColor, StyleSheet, type TextStyle, type ViewStyle } from 'react-native';

import palette from './palette.json';

const { camouflage, seedColor: paletteSeed, game, ...fallback } = palette;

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
  /** The game's own colours (palette.json's `game`): the same on both platforms, as they carry meaning on the map. */
  game,
  white: '#ffffff',
  scrim: 'rgba(0,0,0,0.6)',
  shadow: '#000000',
  /** The playground's fill on the map: the accent at 15% opacity. */
  playgroundFill: withAlpha(themed.accent, '26'),
};

/** Spacing on a 4 pt grid; 2 only for hairline gaps. */
export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** Corner radii; `round` makes a circle of any square. */
const radius = { xs: 4, sm: 8, md: 12, lg: 16, round: 999 } as const;

const opacity = { /** Controls floating over the map. */ overlay: 0.95, /** Disabled or busy. */ dimmed: 0.65 } as const;

/**
 * The platform's type scale for the app's running text: iOS text styles, Android's Material 3 type scale.
 * Without a weight where a role's weight comes from the style it is combined with.
 */
const type = Platform.select({
  ios: {
    title: { fontSize: 20, lineHeight: 25 }, // Title 3
    body: { fontSize: 17, lineHeight: 22 }, // Body
    subhead: { fontSize: 15, lineHeight: 20 }, // Subheadline
    footnote: { fontSize: 13, lineHeight: 18 }, // Footnote
    caption: { fontSize: 12, lineHeight: 16 }, // Caption 1
    micro: { fontSize: 11, lineHeight: 13 }, // Caption 2
    label: { fontSize: 17, lineHeight: 22, fontWeight: '600' }, // Headline
    sectionTitle: { fontSize: 13, lineHeight: 18, letterSpacing: 0.3 }, // Footnote, as in grouped lists
  },
  default: {
    title: { fontSize: 22, lineHeight: 28 }, // Title Large
    body: { fontSize: 16, lineHeight: 24 }, // Body Large
    subhead: { fontSize: 14, lineHeight: 20 }, // Title Small
    footnote: { fontSize: 12, lineHeight: 16 }, // Body Small
    caption: { fontSize: 12, lineHeight: 16 }, // Label Medium
    micro: { fontSize: 11, lineHeight: 16 }, // Label Small
    label: { fontSize: 14, lineHeight: 20, fontWeight: '500' }, // Label Large
    sectionTitle: { fontSize: 16, lineHeight: 24, fontWeight: '500' }, // Title Medium, as in FieldSection
  },
}) satisfies Record<string, TextStyle>;

/** Display text of the game itself (join codes, the countdown, map pins): its own look on both platforms. */
/** iOS: SF Rounded, the system font's rounded design, for the game's own text; Android keeps Roboto. */
const rounded: TextStyle = Platform.OS === 'ios' ? { fontFamily: 'ui-rounded' } : {};

const display = {
  countdown: { ...rounded, fontSize: 160, fontWeight: '700' },
  code: { ...rounded, fontSize: 28, fontWeight: '700', letterSpacing: 4 },
  pinNumber: { ...rounded, fontSize: 14, fontWeight: '700' },
  pinLabel: { ...rounded, fontSize: 11, fontWeight: '700' },
  dotLabel: { ...rounded, fontSize: 9, fontWeight: '700' },
  /** Digits of equal width, so a running time does not jitter. */
  timer: { ...rounded, fontSize: 28, lineHeight: 32, fontWeight: '700', fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;

/** The display sizes, for SwiftUI text (see RollingNumber), which takes them as plain numbers. */
export const displaySize = { countdown: display.countdown.fontSize, timer: display.timer.fontSize } as const;

/** Colours of running text: iOS's label colours (the app is always dark, see app.json), Android's Material roles. */
const textColors = Platform.OS === 'ios'
  ? { primary: PlatformColor('label'), secondary: PlatformColor('secondaryLabel') }
  : { primary: colors.text, secondary: colors.hint };

/** Theme of every native control's Host (see NativeHost): dark, and seeded like the colours above when a seed is set. */
export const composeTheme = { colorScheme: 'dark', seedColor } as const;

/**
 * iOS: the scheme of the glass controls over a map (see IconButton, the game's HUD). The map is always light, so is
 * their glass: dark symbols and text on it, as in Apple Maps, instead of the app's dark scheme with too little contrast.
 */
export const overMapScheme = 'light';

/** Styles of @expo/ui's components, which take plain objects instead of StyleSheet entries. */
export const nativeStyles = {
  button: { width: '100%' },
  /** A disabled button that stays pressable to explain itself. */
  explainingButton: { width: '100%', opacity: opacity.dimmed },
  /** Compose Text in the Material top app bar. */
  headerTitle: { typography: 'titleLarge' },
  /** Compose Text on a joker card: the uses left, the joker's name (larger on the open card), whether it can be used. */
  jokerCount: { typography: 'headlineMedium', fontWeight: 'bold' },
  jokerTitle: { typography: 'titleMedium' },
  jokerTitleOpen: { typography: 'headlineSmall' },
  jokerStatus: { typography: 'bodyMedium' },
} as const;

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: space.xl, gap: space.lg, maxWidth: 680, width: '100%', alignSelf: 'center' },
  heading: { color: textColors.primary, ...type.title },
  text: { color: textColors.primary, ...type.body },
  error: { color: colors.error },
  mapContainer: { borderRadius: radius.lg, overflow: 'hidden' },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: space.xl, gap: space.md },
  row: { flexDirection: 'row', gap: space.md, flexWrap: 'wrap' },
  /** A native button's host: shares a row with its neighbours, like the buttons in LobbyActions. */
  nativeButton: { flexGrow: 1 },
  dimmed: { opacity: opacity.dimmed },
  secondaryButtonText: { color: colors.accent, ...type.label, textAlign: 'center' },
  code: { color: colors.accent, ...display.code },
  hint: { color: textColors.secondary, ...type.footnote },
  flex: { flex: 1 },
  gapSmall: { gap: space.sm },
  gapTiny: { gap: space.xs },
  gapMedium: { gap: space.md },
  gapLarge: { gap: space.xxl },
  alignEnd: { alignSelf: 'flex-end' },
  centerText: { textAlign: 'center' },
  boldText: { fontWeight: '700' },
  accentText: { color: colors.accent },
  routeStartText: { color: colors.game.routeStart },
  routeTargetText: { color: colors.game.routeTarget },
  routePinText: { color: colors.game.routePin },
  runnerText: { color: colors.game.runner },
  hunterText: { color: colors.game.hunter },
  /** iOS: reaches past the scroll content, so the pattern also fills short screens, overscroll and wide iPads. */
  camouflage: { position: 'absolute', top: -1000, bottom: -1000, left: -400, right: -400 },
  centeredScreen: { justifyContent: 'center', padding: space.xl },
  countdownScreen: { alignItems: 'center', justifyContent: 'center', padding: space.xxxl, gap: space.lg },
  countdown: { color: colors.accent, ...display.countdown },
  modalBackdrop: { flex: 1, backgroundColor: colors.scrim, justifyContent: 'center', padding: space.xl },
  hudZone: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-start', gap: space.sm },
  /** A bar pinned below a screen's scrolling content, e.g. the lobby's status and buttons. */
  bottomBar: { backgroundColor: colors.card, paddingHorizontal: space.xl, paddingTop: space.md, gap: space.md },
  /** iOS: the bar floats over the content's end, which scrolls under its blur, as iOS's toolbars. */
  floatingBottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});

/** Dynamic styles: functions of props/state/insets. */
type Insets = { top: number; bottom: number; left: number; right: number };

export const dynamicStyles = {
  hudFill: (insets: Insets): ViewStyle => ({
    paddingTop: insets.top + space.sm,
    paddingBottom: insets.bottom + space.md,
    paddingLeft: insets.left + space.md,
    paddingRight: insets.right + space.md,
  }),
  /** Android: a sheet's content clear of the navigation bar, which the sheet reaches under; iOS's sheet keeps clear itself. */
  sheetBottom: (bottomInset: number): ViewStyle => ({ paddingBottom: space.xl + (Platform.OS === 'android' ? bottomInset : 0) }),
  /** A footer's bottom padding: clear of the home indicator or the navigation bar. */
  bottomBarFill: (bottomInset: number): ViewStyle => ({ paddingBottom: Math.max(bottomInset, space.lg) }),
  /** Material places a FAB 16 dp from the screen's bottom and end edges, here clear of the system bars. */
  fab: (insets: Insets): ViewStyle => ({ right: insets.right + space.lg, bottom: insets.bottom + space.lg }),
  /** The fullscreen toggle, as far from the map's edges as the map's other controls. */
  fullscreenToggle: (insets?: Pick<Insets, 'top' | 'right'>): ViewStyle => ({
    top: (insets?.top ?? 0) + space.lg,
    right: (insets?.right ?? 0) + space.lg,
  }),
  pinHead: (color: string): ViewStyle => ({ backgroundColor: color }),
  pinTail: (color: string): ViewStyle => ({ borderTopColor: color }),
  crosshairAt: (anchor: { x: number; y: number }): ViewStyle => ({
    left: anchor.x - 12, top: anchor.y - 12, right: undefined, bottom: undefined, width: 24, height: 24,
  }),
  locate: (inset?: { right?: number; bottom?: number }): ViewStyle => ({
    right: space.lg + (inset?.right ?? 0),
    bottom: space.lg + (inset?.bottom ?? 0),
  }),
  /** Turns an icon, in degrees clockwise, e.g. the north arrow against the map. */
  rotated: (degrees: number) => ({ transform: [{ rotate: `${degrees}deg` }] }),
  replayProgress: (share: number): ViewStyle => ({ width: `${share * 100}%` }),
  /** iOS: the content's padding plus a bar floating over its end. */
  extraBottom: (inset: number): ViewStyle => ({ paddingBottom: (styles.content.padding as number) + inset }),
  /** Android: the content's padding plus the navigation bar, so the last element clears it. */
  scrollBottom: (bottomInset: number): ViewStyle => ({ paddingBottom: (styles.content.padding as number) + bottomInset }),
  camouflageTiles: (width: number): ViewStyle => ({ width }),
  navigationBar: (height: number): ViewStyle => ({ position: 'absolute', left: 0, right: 0, bottom: 0, height, backgroundColor: colors.background }),
};

/**
 * iOS: a card's material, as iOS raises content over a background: a light frosted blur, lighter than the screen, the
 * camouflage showing through. Partly applied: iOS's materials at full strength blur the coarse pattern into one flat
 * grey. Android keeps the solid Material surface.
 */
export const cardMaterial = { tint: 'dark', intensity: 80 } as const;

/** A card drawn as a blur: its own colour left out, as the material brings it, and its content clipped to its corners. */
export const cardStyles = StyleSheet.create({
  blurred: { backgroundColor: 'transparent', overflow: 'hidden' },
});

/** Camouflage tiles, laid out by hand. */
export const camouflageStyles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap' },
  tile: { width: 320, height: 320, opacity: 1 },
});

/** A control floating over the map or the game screen: the HUD's icon buttons and every map control. */
const floatingSurface: ViewStyle = { backgroundColor: colors.card, borderRadius: radius.md, opacity: opacity.overlay };

/** Game screen overlay (HUD, pills, icon buttons). */
export const overlay = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, gap: space.sm },
  hud: { ...floatingSurface, padding: space.md, gap: space.xs },
  /** The HUD's main line: who the player is on the left, the next reveal on the right. */
  hudMain: { flexDirection: 'row', justifyContent:"flex-end", alignItems: 'center', gap: space.md },
  hudTimer: { alignItems: 'flex-end' },
  timer: { color: colors.accent, ...display.timer },
  /** Urgent news below the HUD (a hunter nearby, outside the playground): the error colour, to be seen at a glance. */
  banner: { backgroundColor: colors.error, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm },
  bannerText: { color: colors.card, ...type.label },
  /** A technical problem below the HUD (connection, location): quieter than a banner, an icon telling its source. */
  notice: { ...floatingSurface, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.md },
  pill: { ...floatingSurface, paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 40, justifyContent: 'center' },
  bar: { flexDirection: 'row', gap: space.sm },
  icon: { ...floatingSurface, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});

/** Android: the overflow menu's button in the Material header. */
export const homeHeader = StyleSheet.create({
  more: { padding: space.xs },
});

/**
 * iOS: the look of every native header item (Stack.Toolbar): the system's plain glass with white content, like the
 * back button, which iOS draws itself and does not let tint.
 */
export const headerItem = { variant: 'plain', tintColor: colors.white } as const;

/** Home screen: Android's floating "New game" button, and room for it below the content. */
export const homeStyles = StyleSheet.create({
  fab: { position: 'absolute' },
  fabSpace: { height: 72 },
});

/** Joker cell picker. */
export const picker = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm },
  rowTight: { gap: space.xs },
  cell: { flex: 1, aspectRatio: 1, maxWidth: 56, minHeight: 40, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  cellTight: { minHeight: 32 },
  /** A cell with a word instead of a number: shares the row's whole width instead of being square. */
  cellWide: { aspectRatio: undefined, maxWidth: undefined, minHeight: 44, paddingHorizontal: space.sm },
  selected: { backgroundColor: colors.accent },
  label: { color: colors.accent, ...type.subhead, fontWeight: '700' },
  labelSmall: { ...type.micro },
  selectedLabel: { color: colors.background },
  list: { gap: space.sm },
});

/** Playground map, markers, crosshair, map controls. */
export const mapStyles = StyleSheet.create({
  map: { height: 360, width: '100%' },
  fullscreen: { flex: 1, width: '100%' },
  square: { width: '100%', aspectRatio: 1 },
  // Marks where the grid lands when the map comes to rest.
  crosshair: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  crossH: { position: 'absolute', width: 24, height: 2, backgroundColor: colors.accent },
  crossV: { position: 'absolute', width: 2, height: 24, backgroundColor: colors.accent },
  controls: { position: 'absolute', right: space.lg, bottom: space.lg, alignItems: 'flex-end', gap: space.sm },
  /** Every map control: type, align, north, locate and the fullscreen toggle. */
  control: { ...overlay.icon },
  /** The fullscreen toggle's place: the top end of the map. */
  controlTopEnd: { position: 'absolute' },
  busy: { opacity: opacity.dimmed },
  locateError: { color: colors.card, backgroundColor: colors.error, borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: space.xs, ...type.caption },
  numberedPin: { width: 32, height: 40 },
  pinHead: { position: 'absolute', top: 0, left: 0, width: 32, height: 32, borderRadius: radius.round, borderWidth: 2, borderColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  pinTailBorder: { position: 'absolute', top: 26, left: 8, width: 0, height: 0, borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 14, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.white },
  pinTail: { position: 'absolute', top: 28, left: 11, width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent' },
  pinNumber: { color: colors.white, ...display.pinNumber },
  /** A live position, drawn like the platforms' own location dot: a filled circle in a white ring, lifted by a shadow. */
  dot: {
    width: 20, height: 20, borderRadius: radius.round, borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center',
    shadowColor: colors.shadow, shadowOpacity: 0.3, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 3,
  },
  dotLabel: { color: colors.white, ...display.dotLabel },
  label: { color: colors.background, backgroundColor: colors.white, padding: space.xxs, borderRadius: radius.xs, ...display.pinLabel },
});

/**
 * FormSection, copying @expo/ui's FieldSection: on Android tiles 2 dp apart with 20 dp corners at the group's ends
 * and 4 dp between, on iOS one block with a 10 pt radius and hairline separators inset by 16 pt.
 * These copy the platforms' own values, so they stay off the radius scale.
 */
export const formStyles = StyleSheet.create({
  section: { gap: space.sm },
  title: { color: textColors.secondary, ...type.sectionTitle, paddingHorizontal: space.lg },
  group: Platform.select({
    android: { gap: space.xxs },
    default: { backgroundColor: colors.card, borderRadius: 10, overflow: 'hidden' },
  }),
  row: Platform.select({
    android: { backgroundColor: colors.card, borderRadius: radius.xs, paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm },
    default: { paddingHorizontal: space.lg, paddingVertical: 11, gap: space.sm },
  }),
  first: { borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  last: { borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: space.lg, backgroundColor: colors.placeholder },
  footer: { color: textColors.secondary, ...type.footnote, paddingHorizontal: space.lg },
  /** The title, and at its end the info button when the footer shows as one. */
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingRight: space.lg },
  titleText: { flex: 1 },
  info: { marginLeft: space.sm },
  /** Back from a drilled-down view (e.g. one joker) to its list. */
  backRow: { flexDirection: 'row', alignItems: 'center', gap: space.xxs, alignSelf: 'flex-start' },
  /** A row's content with a control at its end, like a settings row. */
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  /** An icon button at a row's end: at least the platforms' minimum touch size. */
  trailingButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});

/** Titled slider: the title and the value on one line above the native slider. */
export const sliderStyles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.sm },
});

/** A bottom sheet's content (map type, join codes): the native sheet brings its own background and drag handle. */
export const sheetStyles = StyleSheet.create({
  content: { paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: space.xxl, gap: space.lg },
  /**
   * iOS: the app's olive instead of the system's glass, which a sheet cannot tint, only replace; a little
   * translucent, so it stays a layer above the screen. Android: the plain background instead of Material's sheet
   * colour, a surface tinted towards the primary.
   */
  background: Platform.select({ ios: { backgroundColor: withAlpha(colors.background, 'CC') }, default: { backgroundColor: colors.background } }),
});

/** Fullscreen map wrapper. */
export const fullscreenStyles = StyleSheet.create({
  full: { flex: 1, backgroundColor: colors.background },
  footer: { maxHeight: '50%', backgroundColor: colors.card },
  footerScroll: { flexGrow: 0 },
  footerContent: { padding: space.md },
});

/** Result replay: a tall touch area around a thin rail. */
export const replayStyles = StyleSheet.create({
  scrubber: { height: 32, justifyContent: 'center' },
  rail: { height: 6, borderRadius: radius.round, backgroundColor: colors.background, overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: colors.accent },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.sm },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  legendDot: { width: 12, height: 12, borderRadius: radius.round },
});
