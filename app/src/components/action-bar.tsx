import { Pressable, Text, View } from 'react-native';

import HudIconButton from '@/components/hud-icon-button';
import { useT } from '@/i18n';
import { overlay, styles } from '@/styles';

type DrawingBarProps = { hasSketches: boolean; onDone: () => void; onClear: () => void };

/** While drawing, a toolbar of its own replaces the normal buttons. */
function DrawingBar({ hasSketches, onDone, onClear }: DrawingBarProps) {
  const t = useT();
  return (
    <View style={overlay.bar}>
      <Pressable accessibilityRole="button" onPress={onDone} style={overlay.pill}>
        <Text style={styles.secondaryButtonText}>{t('sketch.done')}</Text>
      </Pressable>
      {hasSketches && <Pressable accessibilityRole="button" onPress={onClear} style={overlay.pill}>
        <Text style={[styles.secondaryButtonText, styles.error]}>{t('sketch.clear')}</Text>
      </Pressable>}
    </View>
  );
}

type RunnerAction = { busy: boolean; disabled: boolean; onPress: () => void };
type HudActionsProps = { canSketch: boolean; onJokers?: () => void; onInfo: () => void; onDraw: () => void; catchAction?: RunnerAction; finishAction?: RunnerAction; onTimeline?: () => void };

function HudActions({ canSketch, onJokers, onInfo, onDraw, catchAction, finishAction, onTimeline }: HudActionsProps) {
  const t = useT();
  return (
    <View style={overlay.bar}>
      <HudIconButton
        icon="information-circle-outline"
        size={24}
        label={t('game.info')}
        onPress={onInfo}
      />
      {onTimeline && <HudIconButton icon="list-outline" size={22} label={t('timeline.open')} onPress={onTimeline} />}
      {onJokers && <HudIconButton icon="flash-outline" size={22} label={t('joker.button')} onPress={onJokers} />}
      {catchAction && <HudIconButton icon="hand-left-outline" size={22} label={t(catchAction.busy ? 'catch.sending' : 'catch.button')} disabled={catchAction.disabled} accessibilityState={{ busy: catchAction.busy }} onPress={catchAction.onPress} testID="game-catch" />}
      {finishAction && <HudIconButton icon="flag-outline" size={22} label={t(finishAction.busy ? 'finish.sending' : 'finish.button')} disabled={finishAction.disabled} accessibilityState={{ busy: finishAction.busy }} onPress={finishAction.onPress} />}
      {canSketch && <HudIconButton icon="brush-outline" size={22} label={t('sketch.draw')} onPress={onDraw} />}
    </View>
  );
}

type ActionBarProps = {
  drawing: boolean;
  canSketch: boolean;
  /** Opens the jokers sheet; absent when the player cannot use jokers. */
  onJokers?: () => void;
  hasSketches: boolean;
  /** Opens the info sheet. */
  onInfo: () => void;
  onDraw: () => void;
  onDoneDrawing: () => void;
  onClearSketches: () => void;
  catchAction?: RunnerAction;
  finishAction?: RunnerAction;
  /** Opens the timeline sheet; spectators only. */
  onTimeline?: () => void;
};

/** Bottom bar: the drawing toolbar while drawing, the normal buttons otherwise. */
export default function ActionBar({ drawing, canSketch, onJokers, hasSketches, onInfo, onDraw, onDoneDrawing, onClearSketches, catchAction, finishAction, onTimeline }: ActionBarProps) {
  if (drawing) return <DrawingBar hasSketches={hasSketches} onDone={onDoneDrawing} onClear={onClearSketches} />;
  return <HudActions canSketch={canSketch} onJokers={onJokers} onInfo={onInfo} onDraw={onDraw} catchAction={catchAction} finishAction={finishAction} onTimeline={onTimeline} />;
}
