import { Text, View } from 'react-native';

import type { GameResultResponse, ResultPlayerResponse } from '@/api/types';
import FormSection from '@/components/form-section';
import { TimelineEntry } from '@/components/timeline-entries';
import { formatResultTime } from '@/game-result';
import { useT } from '@/i18n';
import { clockTime, formatDuration } from '@/lobby';
import { timelineKey } from '@/timeline';
import { formStyles, styles } from '@/styles';

/** A row of facts: what, and its value at the end, like a native form's value row. */
function ValueRow({ label, value, testID }: { label: string; value: string; testID?: string }) {
  return (
    <View style={formStyles.inlineRow}>
      <Text style={[styles.text, styles.flex]} testID={testID && `${testID}-name`}>{label}</Text>
      <Text style={styles.hint} testID={testID && `${testID}-value`}>{value}</Text>
    </View>
  );
}

/** A player's row: the name, and at its end when a runner was caught or finished, or a hunter's team. */
function PlayerRow({ player }: { player: ResultPlayerResponse }) {
  const t = useT();
  const value = player.runner
    ? t(player.runner.status === 'caught' ? 'result.caughtAt' : 'result.finishedAt', { time: clockTime(player.runner.endedAt) })
    : player.hunterTeam ?? (player.team === 'hunter' ? t('result.noHunterTeam') : '');
  return <ValueRow label={player.name} value={value} testID={`result-${player.team}${player.runner ? `-${player.runner.status}` : ''}`} />;
}

/** One team's players, a row each; nothing for a team nobody was in. */
function TeamSection({ title, players, footer }: { title: string; players: ResultPlayerResponse[]; footer?: string }) {
  if (players.length === 0) return null;
  return (
    <FormSection title={title} footer={footer}>
      {players.map((p) => <PlayerRow key={p.playerId} player={p} />)}
    </FormSection>
  );
}

const playersIn = (result: GameResultResponse, team: ResultPlayerResponse['team']) => result.players.filter((p) => p.team === team);

/** The ended game below the replay: when it ran, who played in which team and how it went for them, and every event. */
export default function GameResultSummary({ result }: { result: GameResultResponse }) {
  const t = useT();
  return (
    <>
      <FormSection title={t('result.ended')} footer={t('result.summaryOnly')}>
        <ValueRow label={t('result.start')} value={formatResultTime(result.startsAt)} />
        <ValueRow label={t('result.end')} value={formatResultTime(result.endedAt)} />
        <ValueRow label={t('result.durationLabel')} value={t('result.duration', { time: formatDuration(result.durationSeconds) })} />
      </FormSection>
      <TeamSection title={t('team.runners')} players={playersIn(result, 'runner')} />
      <TeamSection title={t('team.hunters')} players={playersIn(result, 'hunter')} />
      <TeamSection title={t('team.spectators')} players={playersIn(result, 'spectator')} footer={t('result.spectator')} />
      {/* Oldest first: a finished game reads from start to end. */}
      {result.events.length > 0 && <FormSection title={t('timeline.title')}>
        {result.events.map((event) => <TimelineEntry key={timelineKey(event)} event={event} />)}
      </FormSection>}
    </>
  );
}
