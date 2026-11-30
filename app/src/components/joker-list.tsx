import { Shapes } from '@expo/ui/jetpack-compose/modifiers';
import { ContentUnavailableView } from '@expo/ui/swift-ui';
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Animated, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { JokerRequest, JokerResponse } from '@/api/client';
import type { Coordinates, GameStateResponse, Playground } from '@/api/types';
import Button from '@/components/button';
import FormSection from '@/components/form-section';
import { JokerCardGrid, OpenJokerCard, type JokerCard } from '@/components/joker-cards';
import NativeHost from '@/components/native-host';
import { inform } from '@/confirm';
import PlaygroundMap from '@/components/playground-map';
import { getLanguage, translate, useT } from '@/i18n';
import { isSpectator, ownPlayer } from '@/game-state';
import { withSelectionTick } from '@/haptics';
import { JOKER_TITLE_KEYS as TITLE_KEYS } from '@/joker-settings';
import { REVEAL_JOKER_KINDS, TRAP_STATUS_KEYS, locatedEntries, pendingRevealJokerAt, remainingUses, trapStatus, zoneAlertEntries, type JokerUse } from '@/lobby';
import { cellAt } from '@/playground';
import { colors, dynamicStyles, formStyles, picker, styles } from '@/styles';
import { useJokerUse } from '@/use-joker-use';
import { usePushTransition } from '@/use-push-transition';

const TEXT_KEYS = {
  showRunners: 'joker.showRunners.text', queryZone: 'joker.queryZone.text', zoneOnly: 'joker.zoneOnly.text', fakePosition: 'joker.fakePosition.text',
  showHunters: 'joker.showHunters.text', compass: 'joker.compass.text', trap: 'joker.trap.text',
} as const;

/** Each card's icon (an SF Symbol on iOS, a Material Symbol on its own expressive shape on Android). */
const LOOKS = {
  showRunners: { symbol: 'eye.fill', icon: require('../../assets/icons/visibility.xml'), shape: Shapes.Material.Cookie9Sided },
  queryZone: { symbol: 'square.grid.3x3.fill', icon: require('../../assets/icons/grid_view.xml'), shape: Shapes.Material.Clover4Leaf },
  compass: { symbol: 'location.north.circle.fill', icon: require('../../assets/icons/explore.xml'), shape: Shapes.Material.Sunny },
  trap: { symbol: 'scope', icon: require('../../assets/icons/crisis_alert.xml'), shape: Shapes.Material.Boom },
  zoneOnly: { symbol: 'square.dashed', icon: require('../../assets/icons/blur_on.xml'), shape: Shapes.Material.PuffyDiamond },
  fakePosition: { symbol: 'theatermasks.fill', icon: require('../../assets/icons/theater_comedy.xml'), shape: Shapes.Material.Ghostish },
  showHunters: { symbol: 'binoculars.fill', icon: require('../../assets/icons/person_search.xml'), shape: Shapes.Material.Cookie6Sided },
  zoneAlert: { symbol: 'bell.badge.fill', icon: require('../../assets/icons/notifications_active.xml'), shape: Shapes.Material.SoftBurst },
  located: { symbol: 'location.viewfinder', icon: require('../../assets/icons/my_location.xml'), shape: Shapes.Material.Clover8Leaf },
} as const satisfies Record<NonNullable<JokerView>, Pick<JokerCard, 'symbol' | 'icon' | 'shape'>>;

/** What the jokers sheet shows: every card, or one opened (a joker, or the runner's zone alerts / located entries). */
export type JokerView = JokerResponse['kind'] | 'zoneAlert' | 'located' | null;

/** A joker's card: its uses left, and whether it can be used now or why not. */
function jokerCard(joker: JokerResponse, state: GameStateResponse, t: ReturnType<typeof useT>): JokerCard<NonNullable<JokerView>> {
  const allowance = state.jokerSettings[joker.kind].allowance;
  const remaining = remainingUses(state, joker);
  const hasPosition = !!state.players.find((p) => p.playerId === state.playerId)?.position;
  const waitsForReveal = !!pendingRevealJokerAt(state) && REVEAL_JOKER_KINDS.includes(joker.kind);
  const status = allowance === 0 ? 'joker.status.off'
    : remaining === 0 ? 'joker.status.usedUp'
      : !joker.available || (joker.kind === 'compass' && !hasPosition) ? 'joker.status.notYet'
        : waitsForReveal ? 'joker.status.pending' : 'joker.status.ready';
  return {
    key: joker.kind, title: t(TITLE_KEYS[joker.kind]), ...LOOKS[joker.kind], count: { value: remaining, max: allowance },
    status: t(status), ready: status === 'joker.status.ready', spent: allowance === 0 || remaining === 0,
  };
}

/** The cards: a joker each, then for runners how often hunters came into their zone and located them. */
function jokerCards(state: GameStateResponse, t: ReturnType<typeof useT>): JokerCard<NonNullable<JokerView>>[] {
  const cards = state.jokers.map((joker) => jokerCard(joker, state, t));
  if (state.team !== 'runner') return cards;
  const alertsOn = state.jokerSettings.zoneAlert.enabled;
  return [
    ...cards,
    {
      key: 'zoneAlert', title: t('joker.zoneAlert.title'), ...LOOKS.zoneAlert, count: { value: zoneAlertEntries(state).length },
      status: t(alertsOn ? 'joker.status.passive' : 'joker.status.off'), ready: false, spent: !alertsOn,
    },
    {
      key: 'located', title: t('joker.located.title'), ...LOOKS.located, count: { value: locatedEntries(state).length },
      status: t('joker.status.passive'), ready: false, spent: false,
    },
  ];
}

/**
 * The jokers, drilled down inside one sheet: first every card, two by two, with what is left, then the tapped one
 * larger with what it does, a two-step button to use it, and every use so far.
 */
export default function JokerList({ state, error, onUse, view, onView }: {
  state: GameStateResponse;
  error: string;
  onUse: (joker: JokerRequest) => Promise<void>;
  view: JokerView;
  onView: (view: JokerView) => void;
}) {
  const t = useT();
  const runnerStatus = ownPlayer(state)?.runner?.status;
  // Drilling in and back out slides like a navigation push.
  const transition = usePushTransition(view);
  const insets = useSafeAreaInsets();

  if (isSpectator(state) || runnerStatus === 'caught' || runnerStatus === 'finished') {
    return <NoJokers text={t(isSpectator(state) ? 'spectator.noJokers' : runnerStatus === 'caught' ? 'catch.noJokers' : 'finish.noJokers')} />;
  }
  const cards = jokerCards(state, t);
  if (cards.length === 0) return <NoJokers text={t('joker.none')} />;

  const card = cards.find((c) => c.key === view);
  const joker = state.jokers.find((j) => j.kind === view);
  return (
    <Animated.ScrollView nestedScrollEnabled style={transition} contentContainerStyle={[styles.content, dynamicStyles.sheetBottom(insets.bottom)]}>
      {!card && <Text accessibilityRole="header" style={styles.heading}>{t('joker.title')}</Text>}
      {!card && <JokerCardGrid cards={cards} onOpen={onView} />}
      {card && <BackRow onBack={() => onView(null)} />}
      {card && <OpenJokerCard card={card} />}
      {/* Keyed, so a half-confirmed use never carries over to another joker. */}
      {joker && <JokerDetail key={joker.kind} joker={joker} state={state} onUse={onUse} />}
      {view === 'zoneAlert' && <ZoneAlertDetail state={state} />}
      {view === 'located' && <LocatedDetail state={state} />}
      {!!error && <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{error}</Text>}
    </Animated.ScrollView>
  );
}

/** Back from an open card to all of them. */
function BackRow({ onBack }: { onBack: () => void }) {
  const t = useT();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('joker.backToList')} hitSlop={8} onPress={onBack} style={formStyles.backRow} testID="joker-back-to-list">
      <Ionicons name="chevron-back" size={20} color={colors.accent} />
      <Text style={[styles.text, styles.accentText]}>{t('joker.title')}</Text>
    </Pressable>
  );
}

/** No jokers to show: iOS's empty state, as in the system apps; Android a plain line. */
function NoJokers({ text }: { text: string }) {
  const t = useT();
  if (Platform.OS === 'ios') {
    return (
      <NativeHost style={styles.content}>
        <ContentUnavailableView title={t('joker.title')} systemImage="bolt.slash" description={text} />
      </NativeHost>
    );
  }
  return (
    <View style={styles.content}>
      <Text style={styles.heading}>{t('joker.title')}</Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

/** Starts using a joker; a reveal joker while another one's reveal is pending explains that it has to wait. */
function jokerPressHandler(kind: JokerResponse['kind'], pendingRevealAt: string | null, start: (kind: JokerResponse['kind']) => void) {
  if (!pendingRevealAt || !REVEAL_JOKER_KINDS.includes(kind)) return () => start(kind);
  return () => inform(translate('joker.pending.title'), translate('joker.pending.text', { time: time(pendingRevealAt) }));
}

/** Below an open joker's card: what it does, what is left, the two-step button to use it, and every use so far. */
function JokerDetail({ joker, state, onUse }: {
  joker: JokerResponse;
  state: GameStateResponse;
  onUse: (joker: JokerRequest) => Promise<void>;
}) {
  const t = useT();
  const { confirming, cell, setCell, point, setPoint, busy, ready, missing, use, cancel, start } = useJokerUse(state.playground, onUse);
  const confirmKey = confirming === 'fakePosition' || confirming === 'zoneOnly' ? 'joker.confirmPersonal' : state.team === 'runner' ? 'joker.confirmRunner' : 'joker.confirm';
  const pointCell = point && cellAt(state.playground, point);
  // The compass starts at the hunter's own position; the server refuses it without one.
  const hasPosition = !!state.players.find((p) => p.playerId === state.playerId)?.position;
  const pendingRevealAt = pendingRevealJokerAt(state);
  const remaining = remainingUses(state, joker);
  const confirmingThis = joker.available && confirming === joker.kind;
  const idle = joker.available && confirming !== joker.kind;
  const needsPosition = joker.kind === 'compass' && !hasPosition;
  const used = usageRows(joker, state, t);
  return (
    <>
      <Text style={styles.hint}>{t(TEXT_KEYS[joker.kind])}</Text>
      {/* What is left is on the card; used up or off, there is nothing to do here. */}
      {(joker.available || remaining > 0) && <View style={styles.gapMedium}>
        {confirmingThis && joker.kind === 'queryZone' && <CellPicker playground={state.playground} selected={cell} onSelect={setCell} disabled={busy} />}
        {confirmingThis && (joker.kind === 'fakePosition' || joker.kind === 'trap') && <PointPicker playground={state.playground} point={point} onPick={setPoint} />}
        {confirmingThis && <Text style={[styles.text, styles.error]} testID={`joker-confirmation-${joker.kind}`}>
          {joker.kind === 'queryZone' && cell
            ? t('joker.confirmCell', { cell })
            : joker.kind === 'fakePosition' && pointCell
              ? t('joker.confirmPoint', { cell: pointCell })
              : joker.kind === 'trap' && pointCell ? t('joker.trap.confirmPoint', { cell: pointCell }) : t(confirmKey)}
        </Text>}
        {confirmingThis && <Button label={t('joker.confirmYes')} disabled={busy || !ready(joker.kind)} disabledReason={missing(joker.kind)} onPress={() => use(joker.kind)} testID={`joker-confirm-${joker.kind}`} />}
        {confirmingThis && <Button label={t('joker.cancel')} variant="secondary" disabled={busy} onPress={cancel} />}
        {idle && needsPosition && <Text style={styles.hint}>{t('joker.compass.needsPosition')}</Text>}
        {idle && !needsPosition && <Button label={t('joker.use')} onPress={jokerPressHandler(joker.kind, pendingRevealAt, start)} testID={`joker-${pendingRevealAt && REVEAL_JOKER_KINDS.includes(joker.kind) ? 'pending' : 'use'}-${joker.kind}`} />}
        {!joker.available && remaining > 0 && <Text style={styles.hint}>{t('joker.waitForStart')}</Text>}
      </View>}
      {joker.uses.length > 0 && <FormSection title={t('joker.historyHeading')}>{used}</FormSection>}
    </>
  );
}

/** The passive zone alert: whether it is on in this game, and the runner's own alerts, a row each. */
function ZoneAlertDetail({ state }: { state: GameStateResponse }) {
  const t = useT();
  const alerts = zoneAlertEntries(state);
  return (
    <>
      <Text style={styles.hint}>{t('joker.zoneAlert.text')}</Text>
      <FormSection title={t('joker.historyHeading')}>
        {!state.jokerSettings.zoneAlert.enabled
          ? <Text style={styles.hint}>{t('joker.disabled')}</Text>
          : alerts.length === 0
            ? <Text style={styles.hint}>{t('joker.zoneAlert.none')}</Text>
            : alerts.map((alert) => <Text key={alert.id} style={styles.text}>{alert.text}</Text>)}
      </FormSection>
    </>
  );
}

/** Every hunter team's showRunners use that included the runner, a row each: which team, and when. */
function LocatedDetail({ state }: { state: GameStateResponse }) {
  const t = useT();
  const located = locatedEntries(state);
  return (
    <>
      <Text style={styles.hint}>{t('joker.located.text')}</Text>
      <FormSection title={t('joker.historyHeading')}>
        {located.length === 0
          ? <Text style={styles.hint}>{t('joker.located.none')}</Text>
          : located.map((entry) => <Text key={entry.id} style={styles.text}>{entry.text}</Text>)}
      </FormSection>
    </>
  );
}

/** The game's grid as buttons, laid out like the map: rows A, B, … north to south, columns 1, 2, … west to east. */
function CellPicker({ playground, selected, onSelect, disabled }: {
  playground: Playground; selected: string | null; onSelect: (cell: string) => void; disabled: boolean;
}) {
  const t = useT();
  const select = withSelectionTick(onSelect);
  const rows = Array.from({ length: playground.rows }, (_, i) => String.fromCharCode(65 + i));
  const columns = Array.from({ length: playground.columns }, (_, i) => String(i + 1));
  // Many narrow buttons need a smaller label to fit names like "L12".
  const small = playground.columns > 8;
  return (
    <View style={picker.list}>
      <Text style={styles.hint}>{t('joker.chooseCell')}</Text>
      {rows.map((row) => (
        <View key={row} style={[picker.row, small && picker.rowTight]}>
          {columns.map((column) => {
            const cell = row + column;
            const active = cell === selected;
            return (
              <Pressable
                key={cell}
                testID={`joker-cell-${cell}`}
                accessibilityRole="button"
                accessibilityLabel={t('joker.cell', { cell })}
                accessibilityState={{ selected: active, disabled }}
                disabled={disabled}
                onPress={() => select(cell)}
                style={[picker.cell, small && picker.cellTight, active && picker.selected]}>
                <Text style={[picker.label, small && picker.labelSmall, active && picker.selectedLabel]}>{cell}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** A map of the playground whose center is the picked point: the runner moves the map until the crosshair is on it. */
function PointPicker({ playground, point, onPick }: { playground: Playground; point: Coordinates | null; onPick: (point: Coordinates) => void }) {
  const t = useT();
  return (
    <View style={styles.gapTiny}>
      <Text style={styles.hint}>{t('joker.choosePoint')}</Text>
      <PlaygroundMap playground={playground} editable={false} onSelect={noop} onPick={onPick} />
    </View>
  );
}

const noop = () => {};

const time = (iso: string) => new Date(iso).toLocaleTimeString(getLanguage(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });

const nameOf = (state: GameStateResponse, playerId?: string) => state.players.find((player) => player.playerId === playerId)?.name ?? '';

/** Every use of the joker the player may see, oldest first, each with what it showed: one form row per use. */
function usageRows(joker: JokerResponse, state: GameStateResponse, t: ReturnType<typeof useT>): ReactNode {
  switch (joker.kind) {
    case 'zoneOnly':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedBy', { name: nameOf(state, use.usedBy), time: time(use.usedAt) })}>
          <Text style={styles.hint} testID="joker-zone-only-used">{t('joker.zoneOnly.used', { name: nameOf(state, use.usedBy) })}</Text>
        </Used>
      ));
    case 'fakePosition':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedBy', { name: nameOf(state, use.usedBy), time: time(use.usedAt) })}>
          <Text style={styles.hint} testID="joker-fake-position-used">{t('joker.fakePosition.used', { name: nameOf(state, use.usedBy), cell: cellAt(state.playground, use.point) ?? '' })}</Text>
        </Used>
      ));
    case 'queryZone':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
          <Text style={styles.text} testID={`joker-query-zone-${use.cell}-${use.found ? 'found' : 'empty'}`}>{t(use.found ? 'joker.zoneFound' : 'joker.zoneEmpty', { cell: use.cell })}</Text>
        </Used>
      ));
    case 'compass':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
          <Text style={styles.hint} testID={use.bearings.length > 0 ? 'joker-compass-directions' : 'joker-compass-empty'}>{use.bearings.length > 0 ? t('joker.compass.used') : t('joker.noPositions')}</Text>
        </Used>
      ));
    case 'trap':
      return joker.uses.map((use, index) => {
        // As of the last game state; the map's circle follows the clock between polls.
        const status = trapStatus(use, Date.parse(state.serverTime));
        return (
          <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
            <Text style={status === 'triggered' ? [styles.text, styles.error] : styles.hint} testID={`joker-trap-${status}`}>
              {t(TRAP_STATUS_KEYS[status], { time: time(status === 'triggered' && use.triggeredAt ? use.triggeredAt : use.activeAt) })}
            </Text>
          </Used>
        );
      });
    case 'showRunners':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
          <Positions positions={use.positions} state={state} empty={t('joker.noPositions')} />
        </Used>
      ));
    case 'showHunters':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedBy', { name: nameOf(state, use.usedBy), time: time(use.usedAt) })}>
          <Positions positions={use.positions} state={state} empty={t('joker.showHunters.noPositions')} />
        </Used>
      ));
    default:
      return null;
  }
}

function Used({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <View style={styles.gapTiny}>
      <Text style={[styles.text, styles.accentText]}>{heading}</Text>
      {children}
    </View>
  );
}

function Positions({ positions, state, empty }: { positions: JokerUse<'showRunners'>['positions']; state: GameStateResponse; empty: string }) {
  const t = useT();
  if (positions.length === 0) return <Text style={styles.hint}>{empty}</Text>;
  return positions.map((p) => (
    <Text key={p.playerId} style={styles.hint} testID="joker-position">
      {nameOf(state, p.playerId)} · {t('marker.accuracy', { meters: Math.round(p.accuracyMeters), time: time(p.recordedAt) })}
    </Text>
  ));
}
