import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';

import type { JokerRequest, JokerResponse } from '@/api/client';
import type { Coordinates, GameStateResponse, Playground } from '@/api/types';
import Button from '@/components/button';
import FormSection from '@/components/form-section';
import { inform } from '@/confirm';
import PlaygroundMap from '@/components/playground-map';
import { getLanguage, translate, useT } from '@/i18n';
import { isSpectator, ownPlayer } from '@/game-state';
import { withSelectionTick } from '@/haptics';
import { JOKER_TITLE_KEYS as TITLE_KEYS } from '@/joker-settings';
import { REVEAL_JOKER_KINDS, TRAP_STATUS_KEYS, locatedEntries, pendingRevealJokerAt, remainingUses, trapStatus, zoneAlertEntries, type JokerUse } from '@/lobby';
import { cellAt } from '@/playground';
import { colors, formStyles, picker, styles } from '@/styles';
import { useJokerUse } from '@/use-joker-use';
import { usePushTransition } from '@/use-push-transition';

const TEXT_KEYS = {
  showRunners: 'joker.showRunners.text', queryZone: 'joker.queryZone.text', zoneOnly: 'joker.zoneOnly.text', fakePosition: 'joker.fakePosition.text',
  showHunters: 'joker.showHunters.text', compass: 'joker.compass.text', trap: 'joker.trap.text',
} as const;

/** What the jokers sheet shows: the list, or one joker (or the runner's zone alerts / located entries) in detail. */
export type JokerView = JokerResponse['kind'] | 'zoneAlert' | 'located' | null;

/**
 * The jokers, drilled down inside one sheet like a settings list: first a row per joker with what is left, then
 * the picked one in detail with what it does, a two-step button to use it, and every use so far.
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

  if (isSpectator(state) || runnerStatus === 'caught' || runnerStatus === 'finished') {
    return (
      <View style={styles.content}>
        <Text style={styles.heading}>{t('joker.title')}</Text>
        <Text style={styles.text}>{t(isSpectator(state) ? 'spectator.noJokers' : runnerStatus === 'caught' ? 'catch.noJokers' : 'finish.noJokers')}</Text>
      </View>
    );
  }

  const joker = state.jokers.find((j) => j.kind === view);
  return (
    <Animated.ScrollView style={transition} contentContainerStyle={styles.content}>
      {view === null && <JokerOverview state={state} onView={onView} />}
      {/* Keyed, so a half-confirmed use never carries over to another joker. */}
      {joker && <JokerDetail key={joker.kind} joker={joker} state={state} onUse={onUse} onBack={() => onView(null)} />}
      {view === 'zoneAlert' && <ZoneAlertDetail state={state} onBack={() => onView(null)} />}
      {view === 'located' && <LocatedDetail state={state} onBack={() => onView(null)} />}
      {!!error && <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{error}</Text>}
    </Animated.ScrollView>
  );
}

/** A list row that opens a detail: the name, a short value at the end, and a chevron. */
function OverviewRow({ title, value, onPress }: { title: string; value: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${value}`} onPress={onPress} style={formStyles.inlineRow}>
      <Text style={[styles.text, styles.flex]}>{title}</Text>
      <Text style={styles.hint}>{value}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.placeholder} />
    </Pressable>
  );
}

/** The list: a row per joker with its uses left, and for runners their zone alerts and who located them. */
function JokerOverview({ state, onView }: { state: GameStateResponse; onView: (view: JokerView) => void }) {
  const t = useT();
  return (
    <>
      <Text style={styles.heading}>{t('joker.title')}</Text>
      {state.jokers.length === 0 && <Text style={styles.hint}>{t('joker.none')}</Text>}
      {state.jokers.length > 0 && <FormSection title={t('joker.jokersHeading')}>
        {state.jokers.map((joker) => {
          const allowance = state.jokerSettings[joker.kind].allowance;
          const remaining = remainingUses(state, joker);
          return <OverviewRow key={joker.kind} title={t(TITLE_KEYS[joker.kind])} onPress={() => onView(joker.kind)}
            value={allowance === 0 ? t('joker.disabled') : `${remaining}/${allowance}`} />;
        })}
      </FormSection>}
      {state.team === 'runner' && <FormSection title={t('joker.aboutYouHeading')}>
        <OverviewRow title={t('joker.zoneAlert.title')} onPress={() => onView('zoneAlert')}
          value={state.jokerSettings.zoneAlert.enabled ? String(zoneAlertEntries(state).length) : t('joker.disabled')} />
        <OverviewRow title={t('joker.located.title')} onPress={() => onView('located')} value={String(locatedEntries(state).length)} />
      </FormSection>}
    </>
  );
}

/** A detail's top: back to the list, the title, and what it is about. */
function DetailHeader({ title, text, onBack }: { title: string; text: string; onBack: () => void }) {
  const t = useT();
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={t('joker.backToList')} hitSlop={8} onPress={onBack} style={formStyles.backRow}>
        <Ionicons name="chevron-back" size={20} color={colors.accent} />
        <Text style={[styles.text, styles.accentText]}>{t('joker.title')}</Text>
      </Pressable>
      <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
      <Text style={styles.hint}>{text}</Text>
    </>
  );
}

/** Starts using a joker; a reveal joker while another one's reveal is pending explains that it has to wait. */
function jokerPressHandler(kind: JokerResponse['kind'], pendingRevealAt: string | null, start: (kind: JokerResponse['kind']) => void) {
  if (!pendingRevealAt || !REVEAL_JOKER_KINDS.includes(kind)) return () => start(kind);
  return () => inform(translate('joker.pending.title'), translate('joker.pending.text', { time: time(pendingRevealAt) }));
}

/** One joker: what it does, what is left, the two-step button to use it, and every use so far. */
function JokerDetail({ joker, state, onUse, onBack }: {
  joker: JokerResponse;
  state: GameStateResponse;
  onUse: (joker: JokerRequest) => Promise<void>;
  onBack: () => void;
}) {
  const t = useT();
  const { confirming, cell, setCell, point, setPoint, busy, ready, missing, use, cancel, start } = useJokerUse(state.playground, onUse);
  const confirmKey = confirming === 'fakePosition' || confirming === 'zoneOnly' ? 'joker.confirmPersonal' : state.team === 'runner' ? 'joker.confirmRunner' : 'joker.confirm';
  const pointCell = point && cellAt(state.playground, point);
  // The compass starts at the hunter's own position; the server refuses it without one.
  const hasPosition = !!state.players.find((p) => p.playerId === state.playerId)?.position;
  const pendingRevealAt = pendingRevealJokerAt(state);
  const allowance = state.jokerSettings[joker.kind].allowance;
  const remaining = remainingUses(state, joker);
  // Each condition below is one row of the section (a fragment would make several rows one).
  const confirmingThis = joker.available && confirming === joker.kind;
  const idle = joker.available && confirming !== joker.kind;
  const needsPosition = joker.kind === 'compass' && !hasPosition;
  const used = usageRows(joker, state, t);
  return (
    <>
      <DetailHeader title={t(TITLE_KEYS[joker.kind])} text={t(TEXT_KEYS[joker.kind])} onBack={onBack} />
      <FormSection title={t('joker.useHeading')}>
        <Text style={styles.hint}>{allowance === 0 ? t('joker.disabled') : t('joker.remaining', { remaining, allowance })}</Text>
        {confirmingThis && joker.kind === 'queryZone' && <CellPicker playground={state.playground} selected={cell} onSelect={setCell} disabled={busy} />}
        {confirmingThis && (joker.kind === 'fakePosition' || joker.kind === 'trap') && <PointPicker playground={state.playground} point={point} onPick={setPoint} />}
        {confirmingThis && <Text style={[styles.text, styles.error]}>
          {joker.kind === 'queryZone' && cell
            ? t('joker.confirmCell', { cell })
            : joker.kind === 'fakePosition' && pointCell
              ? t('joker.confirmPoint', { cell: pointCell })
              : joker.kind === 'trap' && pointCell ? t('joker.trap.confirmPoint', { cell: pointCell }) : t(confirmKey)}
        </Text>}
        {confirmingThis && <Button label={t('joker.confirmYes')} disabled={busy || !ready(joker.kind)} disabledReason={missing(joker.kind)} onPress={() => use(joker.kind)} />}
        {confirmingThis && <Button label={t('joker.cancel')} variant="secondary" disabled={busy} onPress={cancel} />}
        {idle && needsPosition && <Text style={styles.hint}>{t('joker.compass.needsPosition')}</Text>}
        {idle && !needsPosition && <Button label={t('joker.use')} onPress={jokerPressHandler(joker.kind, pendingRevealAt, start)} />}
        {!joker.available && remaining > 0 && <Text style={styles.hint}>{t('joker.waitForStart')}</Text>}
      </FormSection>
      {joker.uses.length > 0 && <FormSection title={t('joker.historyHeading')}>{used}</FormSection>}
    </>
  );
}

/** The passive zone alert: whether it is on in this game, and the runner's own alerts, a row each. */
function ZoneAlertDetail({ state, onBack }: { state: GameStateResponse; onBack: () => void }) {
  const t = useT();
  const alerts = zoneAlertEntries(state);
  return (
    <>
      <DetailHeader title={t('joker.zoneAlert.title')} text={t('joker.zoneAlert.text')} onBack={onBack} />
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
function LocatedDetail({ state, onBack }: { state: GameStateResponse; onBack: () => void }) {
  const t = useT();
  const located = locatedEntries(state);
  return (
    <>
      <DetailHeader title={t('joker.located.title')} text={t('joker.located.text')} onBack={onBack} />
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
          <Text style={styles.hint}>{t('joker.zoneOnly.used', { name: nameOf(state, use.usedBy) })}</Text>
        </Used>
      ));
    case 'fakePosition':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedBy', { name: nameOf(state, use.usedBy), time: time(use.usedAt) })}>
          <Text style={styles.hint}>{t('joker.fakePosition.used', { name: nameOf(state, use.usedBy), cell: cellAt(state.playground, use.point) ?? '' })}</Text>
        </Used>
      ));
    case 'queryZone':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
          <Text style={styles.text}>{t(use.found ? 'joker.zoneFound' : 'joker.zoneEmpty', { cell: use.cell })}</Text>
        </Used>
      ));
    case 'compass':
      return joker.uses.map((use, index) => (
        <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
          <Text style={styles.hint}>{use.bearings.length > 0 ? t('joker.compass.used') : t('joker.noPositions')}</Text>
        </Used>
      ));
    case 'trap':
      return joker.uses.map((use, index) => {
        // As of the last game state; the map's circle follows the clock between polls.
        const status = trapStatus(use, Date.parse(state.serverTime));
        return (
          <Used key={index} heading={t('joker.usedAt', { time: time(use.usedAt) })}>
            <Text style={status === 'triggered' ? [styles.text, styles.error] : styles.hint}>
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
    <Text key={p.playerId} style={styles.hint}>
      {nameOf(state, p.playerId)} · {t('marker.accuracy', { meters: Math.round(p.accuracyMeters), time: time(p.recordedAt) })}
    </Text>
  ));
}
