import { BottomSheetModal, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import type { RefObject } from 'react';
import { ScrollView, Text } from 'react-native';

import { type GameStateResponse, type PlayerResponse } from '@/api/types';
import Button from '@/components/button';
import FormSection from '@/components/form-section';
import { translateParts, useT } from '@/i18n';
import { TEAM_LABELS } from '@/lobby';
import { isActivePlayer, isSpectator } from '@/game-state';
import { sheetStyles, styles } from '@/styles';
import { useConfirmExit } from '@/use-confirm-exit';
import type { LocationSharing } from '@/use-location-sharing';

// Team-specific texts, so no branching on the team is needed in the markup.
const TEAM_TEXTS = {
  runner: { team: 'team.runner', reveal: 'lobby.revealRunner', legend: 'lobby.legendRunner' },
  hunter: { team: 'team.hunter', reveal: 'lobby.revealHunter', legend: 'lobby.legendHunter' },
  spectator: { team: 'spectator.title', reveal: 'spectator.info', legend: 'spectator.info' },
} as const;

/** Like the jokers sheet: half the screen keeps the map in view, dragged up it gets almost all of it. */
const SNAP_POINTS = ['50%', '92%'];

type Props = {
  sheet: RefObject<BottomSheetMethods | null>;
  state: GameStateResponse;
  me: PlayerResponse | undefined;
  /** Whether a reveal is scheduled, which the sheet explains. */
  revealScheduled: boolean;
  location: LocationSharing;
};

/**
 * The game's info in a native bottom sheet, in form sections: who you are, the route, the map's legend, the runners'
 * outcomes and location sharing; at the end, behind a confirmation, leaving the game.
 */
export default function InfoSheet({ sheet, state, me, revealScheduled, location }: Props) {
  const t = useT();
  const texts = TEAM_TEXTS[state.team];
  const spectator = isSpectator(state);
  const confirmExit = useConfirmExit();
  const caught = state.players.filter((player) => player.runner?.status === 'caught').map((player) => player.name).join(', ');
  const finished = state.players.filter((player) => player.runner?.status === 'finished').map((player) => player.name).join(', ');
  return (
    <BottomSheetModal ref={sheet} backgroundStyle={sheetStyles.background} snapPoints={SNAP_POINTS} enablePanDownToClose>
      <ScrollView contentContainerStyle={styles.content}>
        <FormSection title={t('lobby.youHeading')}>
          <Text style={styles.text}>
            {translateParts('lobby.youAre', {
              team: <Text key="team" style={styles.boldText}>{t(spectator ? 'spectator.title' : texts.team)}</Text>,
            })}
            {me ? ` · ${me.name}` : ''}{me?.hunterTeam ? ` · ${t('lobby.hunterTeam', { name: me.hunterTeam })}` : ''}
          </Text>
          {!spectator && revealScheduled && isActivePlayer(me) && <Text style={styles.hint}>{t(texts.reveal, { minutes: state.revealIntervalMinutes })}</Text>}
        </FormSection>
        {(!!caught || !!finished) && <FormSection title={t(TEAM_LABELS.runner)}>
          {!!caught && <Text style={styles.text}>{t('catch.players', { names: caught })}</Text>}
          {!!finished && <Text style={styles.text}>{t('finish.players', { names: finished })}</Text>}
        </FormSection>}
        {/* Rarely needed and final, so it sits here behind a confirmation. */}
        <Button label={t('game.exit')} variant="secondary" onPress={confirmExit} />
      </ScrollView>
    </BottomSheetModal>
  );
}
