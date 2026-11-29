import { BottomSheetModal, BottomSheetView } from '@expo/ui/community/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';

import { MAX_NAME_LENGTH } from '@/api/client';
import { type PlayerResponse } from '@/api/types';
import Button from '@/components/button';
import FormSection from '@/components/form-section';
import TextField from '@/components/text-field';
import { inform } from '@/confirm';
import { translate, useT } from '@/i18n';
import { hunterGroups, TEAM_LABELS } from '@/lobby';
import { colors, formStyles, sheetStyles, styles } from '@/styles';
import { useHunterTeamSheet } from '@/use-hunter-team-sheet';

/** While ready, the team cannot change: a tap on a row explains this instead of doing nothing. */
const explainLocked = () => inform(translate('lobby.hunterTeamHeading'), translate('lobby.unreadyForTeam'));

/** A tap on a team row: joins it, or while ready explains why the team cannot change; the own team does nothing. */
function teamPressHandler(team: string, me: PlayerResponse, onJoin: (name: string) => void) {
  return () => {
    if (team === me.hunterTeam) return;
    if (me.ready) explainLocked();
    else onJoin(team);
  };
}

/** A team's members on one line, each marked ready or not; the player themselves marked as such. */
function Members({ members, playerId }: { members: PlayerResponse[]; playerId: string }) {
  const t = useT();
  return (
    <Text style={styles.hint} testID={members.some((p) => p.playerId === playerId) ? 'lobby-me' : undefined}>
      {members.map((p, index) => (
        <Text key={p.playerId} style={p.ready && styles.accentText}>
          {index > 0 ? ' · ' : ''}{p.playerId === playerId ? t('common.you', { name: p.name }) : p.name}
          {` ${t(p.ready ? 'lobby.ready' : 'lobby.notReady')}`}
        </Text>
      ))}
    </Text>
  );
}

/**
 * The hunters by hunter team: a row per team with its members and their readiness, hunters without a team last.
 * For a hunter it is also the team picker: the own team checked, a tap on another joins it, and the last row opens
 * a sheet to found a new team. Changing the team needs the hunter not ready. Everyone else just reads it.
 */
export default function HunterSection({ players, playerId, me, busy, newTeam, onNewTeamChange, onJoin, onCreate }: {
  players: PlayerResponse[];
  playerId: string;
  /** The player when they are a hunter and may pick a team; null otherwise. */
  me: PlayerResponse | null;
  busy: boolean;
  newTeam: string;
  onNewTeamChange: (name: string) => void;
  onJoin: (name: string) => void;
  onCreate: () => void;
}) {
  const t = useT();
  const { sheet, show, create } = useHunterTeamSheet(onCreate);
  const groups = hunterGroups(players);
  const hunters = groups.reduce((count, group) => count + group.members.length, 0);
  const locked = busy || !!me?.ready;
  return (
    <>
      <FormSection title={t('lobby.teamCount', { team: t(TEAM_LABELS.hunter), count: hunters })}
        footer={me ? t('lobby.hunterTeamHint') : undefined}>
        {hunters === 0 && <Text style={styles.hint}>{t('lobby.nobody')}</Text>}
        {groups.map(({ team, members }) => {
          const mine = !!me && team === me.hunterTeam;
          const content = (
            <>
              <View style={styles.flex}>
                <Text style={styles.text}>{team ?? t('lobby.withoutTeam')}</Text>
                <Members members={members} playerId={playerId} />
              </View>
              {mine && <Ionicons name="checkmark" size={22} color={colors.accent} />}
            </>
          );
          return me && team !== null
            ? <Pressable key={team} accessibilityRole="button" accessibilityLabel={t('lobby.joinTeam', { name: team })}
              testID={mine ? 'lobby-hunter-team-selected' : undefined}
              accessibilityState={{ selected: mine, disabled: locked }} disabled={busy}
              onPress={teamPressHandler(team, me, onJoin)} style={[formStyles.inlineRow, locked && !mine && styles.dimmed]}>
              {content}
            </Pressable>
            : <View key={team ?? ''} style={formStyles.inlineRow}>{content}</View>;
        })}
        {me && <Pressable accessibilityRole="button" disabled={busy} onPress={me.ready ? explainLocked : show}
          testID="lobby-hunter-new-team"
          style={[formStyles.inlineRow, locked && styles.dimmed]}>
          <Ionicons name="add" size={22} color={colors.accent} />
          <Text style={[styles.text, styles.accentText, styles.flex]}>{t('lobby.newTeam')}</Text>
        </Pressable>}
      </FormSection>
      {me && <BottomSheetModal ref={sheet} backgroundStyle={sheetStyles.background} enablePanDownToClose>
        <BottomSheetView style={sheetStyles.content}>
          <Text accessibilityRole="header" style={styles.heading}>{t('lobby.newTeamTitle')}</Text>
          <TextField label={t('lobby.newTeamName')} value={newTeam} onChangeText={onNewTeamChange} editable={!locked} maxLength={MAX_NAME_LENGTH} testID="lobby-hunter-team-name" />
          <Button label={t('lobby.createTeam')} disabled={locked || !newTeam.trim()}
            disabledReason={!newTeam.trim() ? t('lobby.enterTeamName') : null} onPress={create} testID="lobby-hunter-create-team" />
        </BottomSheetView>
      </BottomSheetModal>}
    </>
  );
}
