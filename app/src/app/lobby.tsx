import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Text } from 'react-native';

import { isGameStateRunnerResponse } from '@/api/types';
import Card from '@/components/card';
import DebugAddPlayer from '@/components/debug-add-player';
import HunterSection from '@/components/hunter-section';
import KeyboardScrollView from '@/components/keyboard-scroll-view';
import LobbyCountdownModal from '@/components/lobby-countdown-modal';
import LobbyFooter from '@/components/lobby-footer';
import JoinCodesSheet from '@/components/join-codes-sheet';
import LobbyMenu, { LobbyToolbar } from '@/components/lobby-menu';
import LobbyTeamCard from '@/components/lobby-team-card';
import LocationPermissionCards from '@/components/location-permission-cards';
import MapScrollView from '@/components/map-scroll-view';
import RunnerSection from '@/components/runner-section';
import { needsLateHunterTeam } from '@/game-state';
import { useT } from '@/i18n';
import { lobbyStatus, noop, playerMarkers, playersByTeam, routeMarkers, startCheckMessage, visibleRoute } from '@/lobby';
import { distanceMeters, START_RADIUS_METERS } from '@/playground';
import { colors, styles } from '@/styles';
import { useJoinCodesSheet } from '@/use-join-codes-sheet';
import { useLobby } from '@/use-lobby';

export default function LobbyScreen() {
  const t = useT();
  const lobby = useLobby();
  const { token, snapshot, state, error, countdown, busy, me, location, sharing, spectator } = lobby;
  const codesSheet = useJoinCodesSheet();
  // iOS: the floating footer's height, so the content's end scrolls clear of it.
  const [footerHeight, setFooterHeight] = useState(0);

  if (!token || !state || !snapshot || state.status === 'ended') {
    // A ScrollView must exist from the first render, or the large header never links to it.
    return (
      <>
        <KeyboardScrollView>
          {error ? <Text style={[styles.text, styles.error]}>{error}</Text> : <ActivityIndicator color={colors.accent} />}
        </KeyboardScrollView>
      </>
    );
  }

  const skipStartPositionCheck = state.startPositionCheckDisabled === true;
  const teams = playersByTeam(state.players);
  const isRunner = isGameStateRunnerResponse(state);
  const route = visibleRoute(state);
  // The server sends the same landmarks to runners and spectators, never hunters.
  const metersToStart = route && me?.position ? distanceMeters(me.position, route.start.coordinates) : null;
  const atStart = metersToStart !== null && metersToStart <= START_RADIUS_METERS;
  const markers = [
    ...(route ? routeMarkers(route) : []),
    ...(!spectator ? playerMarkers(state).filter((marker) => marker.id !== state.playerId) : []),
  ];
  // Only getting ready is blocked; setting yourself not ready always works.
  const readyBlocker = me?.ready ? null
    : lobby.needsHunterTeam ? t('lobby.needHunterTeam')
      : lobby.needsBackground ? t('lobby.backgroundRequired')
        : lobby.needsForeground ? t('lobby.locationRequired')
          : !skipStartPositionCheck && isRunner && !atStart ? startCheckMessage(false, false, metersToStart)
            : null;
  const status = lobbyStatus({ players: state.players, playerId: state.playerId, countdown, readyBlocker });

  return (
    <>
      {/* The join codes and the test mode's explanation are in the header's menu, like the home screen's options. */}
      {Platform.OS === 'ios'
        ? <LobbyToolbar testMode={skipStartPositionCheck} onShowCodes={codesSheet.show} />
        : <Stack.Screen options={{ headerRight: () => <LobbyMenu testMode={skipStartPositionCheck} onShowCodes={codesSheet.show} /> }} />}
      <MapScrollView bottomInset={me ? footerHeight : 0} map={{ playground: state.playground, editable: false, onSelect: noop, markers, locationEnabled: !spectator, rotatable: true }}>
        {/* Joined late: the game runs already, and a hunter only needs a team to play. */}
        {needsLateHunterTeam(state) && <Card><Text style={styles.text}>{t('lobby.lateHunter')}</Text></Card>}
        {!spectator && state.team !== 'spectator' && <LocationPermissionCards
          location={location}
          team={state.team}
          skipStartPositionCheck={skipStartPositionCheck}
          ready={!!me?.ready}
          sharing={sharing}
          needsForeground={lobby.needsForeground}
          needsBackground={lobby.needsBackground}
          onRequestLocation={lobby.requestLocation}
          onRequestBackground={lobby.requestBackground}
        />}
        {/* Each team with what it decides: the runners' route, the hunters' teams. */}
        <RunnerSection players={teams.runner} playerId={state.playerId} runnerState={isRunner && !spectator ? state : null}
          busy={busy} onRegenerate={lobby.changeRoute} />
        <HunterSection players={state.players} playerId={state.playerId} me={!spectator && state.team === 'hunter' && me ? me : null}
          busy={busy} newTeam={lobby.newTeam} onNewTeamChange={lobby.setNewTeam} onJoin={lobby.changeHunterTeam} onCreate={lobby.createTeam} />
        <LobbyTeamCard players={teams.spectator} playerId={state.playerId} />
        {__DEV__ && !spectator && <DebugAddPlayer codes={state.joinCodes} />}
        {!!error && <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{error}</Text>}
      </MapScrollView>
      {/* After the scroll view: on iOS the large title only collapses with the scroll view as the first native child. */}
      <JoinCodesSheet sheet={codesSheet.sheet} codes={state.joinCodes} />
      <LobbyCountdownModal countdown={countdown} />
      {/* Pinned, so why the game has not started and the ready button are always in view. */}
      {me && state.status !== 'running' && <LobbyFooter onHeight={setFooterHeight} status={status} ready={me.ready} busy={busy} readyBlocker={readyBlocker} spectator={spectator}
        onToggleReady={lobby.toggleReady} onLeave={lobby.leave} />}
    </>
  );
}
