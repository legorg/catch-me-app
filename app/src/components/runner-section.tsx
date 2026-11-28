import { Text } from 'react-native';

import { type GameStateRunnerResponse, type PlayerResponse } from '@/api/types';
import Button from '@/components/button';
import FormSection from '@/components/form-section';
import { PlayerRow } from '@/components/lobby-team-card';
import { translateParts, useT } from '@/i18n';
import { routeChangeBlocker, routeTitles, TEAM_LABELS } from '@/lobby';
import { styles } from '@/styles';

// Outside the lobby (the countdown) every runner is ready, so 'notLobby' has the same reason.
const ROUTE_BLOCKER_KEYS = { noneLeft: 'lobby.noRouteChangesLeft', runnerReady: 'lobby.unreadyForRoute', notLobby: 'lobby.unreadyForRoute' } as const;

/**
 * The runners: for a runner first their shared route and a way to get a new one (blocked once a runner is ready,
 * which the rows below show), then a row per runner. Others never see the route, so they get the roster only.
 */
export default function RunnerSection({ players, playerId, runnerState, busy, onRegenerate }: {
  players: PlayerResponse[];
  playerId: string;
  /** The game as a runner sees it; null for hunters and spectators. */
  runnerState: GameStateRunnerResponse | null;
  busy: boolean;
  onRegenerate: () => void;
}) {
  const t = useT();
  const titles = runnerState && routeTitles(runnerState.route);
  const blocker = runnerState && routeChangeBlocker(runnerState);
  return (
    <FormSection title={t('lobby.teamCount', { team: t(TEAM_LABELS.runner), count: players.length })}>
      {players.length === 0 && <Text style={styles.hint}>{t('lobby.nobody')}</Text>}
      {players.map((p) => <PlayerRow key={p.playerId} player={p} playerId={playerId} />)}
      {runnerState && titles && <Text style={styles.text}>
        {translateParts('lobby.route', {
          start: <Text key="start" style={[styles.boldText, styles.routePinText]}>{titles.start}</Text>,
          stop: <Text key="stop" style={[styles.boldText, styles.routePinText]}>{titles.stop}</Text>,
          distance: (runnerState.route.distanceMeters / 1000).toFixed(1),
        })}
      </Text>}
      {runnerState && <Button
        label={t('lobby.newRoute', { count: runnerState.routeRegenerationsLeft })}
        variant="secondary"
        disabled={busy || blocker !== null}
        disabledReason={blocker && t(ROUTE_BLOCKER_KEYS[blocker])}
        onPress={onRegenerate}
      />}
    </FormSection>
  );
}
