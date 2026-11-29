import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { isGameStateHunterResponse, isGameStateRunnerResponse } from '@/api/types';
import ActionBar from '@/components/action-bar';
import ErrorPills from '@/components/error-pills';
import GameHud from '@/components/game-hud';
import InfoSheet from '@/components/info-sheet';
import JokersSheet from '@/components/jokers-sheet';
import LoadingScreen from '@/components/loading-screen';
import PlaygroundMap from '@/components/playground-map';
import TimelineSheet from '@/components/timeline-sheet';
import { compassLines, gameHighlights, gameMarkers, trapMarkers, recentAlerts, secondsUntil, serverNow, sketchLines, trapCircles } from '@/lobby';
import { canFinish, canShareGameLocation, isSpectator, ownPlayer } from '@/game-state';
import { cellAt } from '@/playground';
import { noop } from '@/press';
import { dynamicStyles, overlay, styles } from '@/styles';
import { useActivateJoker } from '@/use-activate-joker';
import { useDrawingControls } from '@/use-drawing-controls';
import { useGameHaptics } from '@/use-game-haptics';
import { useGameLocation } from '@/use-game-location';
import { useGameState, useLobbyUnlessRunning } from '@/use-game-state';
import { useSketching } from '@/use-sketching';
import { useRunnerActions } from '@/use-runner-actions';
import { useJokersSheet } from '@/use-jokers-sheet';
import { useTimeline } from '@/use-timeline';
import { useTimelineSheet } from '@/use-timeline-sheet';
import { useGameNotifications } from '@/use-game-notifications';
import { useInfoSheet } from '@/use-info-sheet';

export default function GameScreen() {
  const insets = useSafeAreaInsets();
  const { token, snapshot, state, now, error, show, fail, running } = useGameState();
  const sketching = useSketching({ token, show, fail });
  const { startDrawing, stopDrawing } = useDrawingControls(sketching);
  const timelineSheet = useTimelineSheet();
  const location = useGameLocation({ token, state });
  const jokersSheet = useJokersSheet();
  const infoSheet = useInfoSheet();
  const useJoker = useActivateJoker(token, show, fail);
  const runnerActions = useRunnerActions({ token, state, receivedAt: snapshot?.receivedAt, show, fail });
  // Only spectators may see the timeline; the server rejects everyone else.
  const showTimeline = timelineSheet.open && isSpectator(state);
  const timeline = useTimeline(token, showTimeline);
  useGameHaptics(state);
  const notificationPermission = useGameNotifications(state, snapshot?.receivedAt ?? 0);
  useLobbyUnlessRunning(state, running);

  if (!token || !state || !snapshot || state.status === 'ended') return <LoadingScreen error={error} />;

  const me = ownPlayer(state);
  const spectator = isSpectator(state);
  const active = canShareGameLocation(state);
  const hunter = active && isGameStateHunterResponse(state) ? state : undefined;
  // The runners share one map: every runner sees its lines, also one who is out, but only active ones draw.
  const runner = isGameStateRunnerResponse(state) ? state : undefined;
  const sketches = hunter?.sketches ?? runner?.sketches ?? [];
  const canSketch = (!!hunter && !!me?.hunterTeam) || (!!runner && active);
  const drawing = canSketch && sketching.drawing;
  const outside = active && !!me?.position && cellAt(state.playground, me.position) === null;
  // Spectators too: they see every position live, but want to know when the hunters will see the runners next.
  const nextReveal = secondsUntil(state.nextRevealAt, state, snapshot.receivedAt, now);
  const alerts = active ? recentAlerts(state, serverNow(state, snapshot.receivedAt, now)) : [];

  return (
    <View style={styles.screen}>
      {/* Dark text over the light map; the layout's light style returns when this screen closes. */}
      <StatusBar style="dark" />
      <View style={StyleSheet.absoluteFill}>
        <PlaygroundMap playground={state.playground} editable={false} onSelect={noop} highlights={gameHighlights(state)} markers={hunter || spectator ? [...gameMarkers(state), ...trapMarkers(state, serverNow(state, snapshot.receivedAt, now))] : gameMarkers(state)} lines={[...sketchLines(sketches), ...(hunter ? compassLines(hunter) : [])]} circles={hunter || spectator ? trapCircles(state, serverNow(state, snapshot.receivedAt, now)) : []} onDraw={drawing ? sketching.send : undefined} locationEnabled={active} rotatable fullscreen controlsInset={{ bottom: insets.bottom, right: insets.right }} />
      </View>
      {/* Floating over the map; touches outside the cards fall through to it. */}
      <View pointerEvents="box-none" style={[overlay.fill, dynamicStyles.hudFill(insets)]}>
        <GameHud nextReveal={nextReveal} outside={outside} drawing={drawing} runnerStatus={me?.runner?.status} spectator={spectator} alerts={alerts} notificationsOff={notificationPermission === 'denied'} />
        {/* Below the HUD, with the screen's other status; the bottom is for actions and the sheets. */}
        <ErrorPills location={active ? location.error : ''} poll={error} sketch={sketching.error} timeline={timeline.error} />
        <View pointerEvents="box-none" style={styles.hudZone}>
          <ActionBar
            drawing={drawing}
            canSketch={canSketch}
            onJokers={active ? jokersSheet.show : undefined}
            hasSketches={sketches.length > 0}
            onInfo={infoSheet.show}
            onDraw={startDrawing}
            onDoneDrawing={stopDrawing}
            onClearSketches={sketching.confirmClear}
            catchAction={state.team === 'runner' && state.status === 'running' && active ? { busy: runnerActions.busy === 'catch', disabled: !!runnerActions.busy, onPress: runnerActions.confirmCatch } : undefined}
            finishAction={active && (canFinish(state, snapshot.receivedAt, now) || runnerActions.busy === 'finish') ? { busy: runnerActions.busy === 'finish', disabled: !!runnerActions.busy, onPress: runnerActions.confirmFinish } : undefined}
            onTimeline={spectator ? timelineSheet.show : undefined}
            alerted={alerts.length > 0}
          />
        </View>
      </View>
      {spectator && <TimelineSheet sheet={timelineSheet.sheet} events={timeline.events} loaded={timeline.loaded} onDismiss={timelineSheet.dismissed} />}
      <InfoSheet sheet={infoSheet.sheet} state={state} me={me} revealScheduled={nextReveal !== null} location={location} />
      <JokersSheet sheet={jokersSheet.sheet} state={state} error={error} onUse={useJoker}
        view={jokersSheet.view} onView={jokersSheet.setView} onDismiss={jokersSheet.dismissed} />
    </View>
  );
}
