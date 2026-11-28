import { Text, View } from 'react-native';

import { type PlayerResponse } from '@/api/types';
import FormSection from '@/components/form-section';
import { useT } from '@/i18n';
import { TEAM_LABELS } from '@/lobby';
import { formStyles, styles } from '@/styles';

/** A player's row: the name (marked for the player themselves), and for runners and hunters the readiness at the end. */
export function PlayerRow({ player, playerId }: { player: PlayerResponse; playerId: string }) {
  const t = useT();
  return (
    <View style={formStyles.inlineRow}>
      <Text style={[styles.text, styles.flex]} testID={player.playerId === playerId ? 'lobby-me' : undefined}>{player.playerId === playerId ? t('common.you', { name: player.name }) : player.name}</Text>
      {player.team !== 'spectator' && <Text style={player.ready ? [styles.text, styles.accentText] : styles.hint}>
        {t(player.ready ? 'lobby.ready' : 'lobby.notReady')}
      </Text>}
    </View>
  );
}

/** The spectators' roster, a row per spectator; they never need to be ready. */
export default function LobbyTeamCard({ players, playerId }: { players: PlayerResponse[]; playerId: string }) {
  const t = useT();
  return (
    <FormSection title={t('lobby.teamCount', { team: t(TEAM_LABELS.spectator), count: players.length })}
      footer={players.length > 0 ? t('spectator.noReady') : undefined}>
      {players.length === 0 && <Text style={styles.hint}>{t('lobby.nobody')}</Text>}
      {players.map((p) => <PlayerRow key={p.playerId} player={p} playerId={playerId} />)}
    </FormSection>
  );
}
