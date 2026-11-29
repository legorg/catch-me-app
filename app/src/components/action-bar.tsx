import { Button as SwiftUIButton, GlassEffectContainer, HStack, Text as SwiftUIText } from '@expo/ui/swift-ui';
import { animation, Animation, buttonStyle, controlSize, foregroundStyle } from '@expo/ui/swift-ui/modifiers';
import { Platform, Pressable, Text, View } from 'react-native';

import IconButton, { glassIconButton, type IconButtonProps } from '@/components/icon-button';
import NativeHost from '@/components/native-host';
import { useT } from '@/i18n';
import { colors, overMapScheme, overlay, space, styles } from '@/styles';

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
type HudActionsProps = {
  canSketch: boolean; onJokers?: () => void; onInfo: () => void; onDraw: () => void;
  catchAction?: RunnerAction; finishAction?: RunnerAction; onTimeline?: () => void;
  /** The runner has a fresh alert (a hunter close, located, a trap): on iOS the catch button breathes. */
  alerted: boolean;
};

/** The normal buttons, in order, as each platform's icon button takes them. */
function useHudButtons({ canSketch, onJokers, onInfo, onDraw, catchAction, finishAction, onTimeline, alerted }: HudActionsProps): IconButtonProps[] {
  const t = useT();
  const buttons: (IconButtonProps | false | undefined)[] = [
    { icon: 'information-circle-outline', symbol: 'info', size: 24, label: t('game.info'), onPress: onInfo },
    onTimeline && { icon: 'list-outline', symbol: 'list.bullet', label: t('timeline.open'), onPress: onTimeline },
    onJokers && { icon: 'flash-outline', symbol: 'bolt', label: t('joker.button'), onPress: onJokers, testID: 'game-jokers' },
    catchAction && {
      icon: 'hand-left-outline', symbol: 'hand.raised', label: t(catchAction.busy ? 'catch.sending' : 'catch.button'), testID: 'game-catch',
      disabled: catchAction.disabled, busy: catchAction.busy, attention: alerted, onPress: catchAction.onPress,
    },
    finishAction && {
      icon: 'flag-outline', symbol: 'flag.checkered', label: t(finishAction.busy ? 'finish.sending' : 'finish.button'), testID: 'game-finish',
      disabled: finishAction.disabled, busy: finishAction.busy, attention: true, onPress: finishAction.onPress,
    },
    canSketch && { icon: 'brush-outline', symbol: 'pencil.tip', label: t('sketch.draw'), onPress: onDraw, testID: 'game-draw' },
  ];
  return buttons.filter((button): button is IconButtonProps => !!button);
}

type ActionBarProps = Omit<HudActionsProps, 'alerted'> & {
  drawing: boolean;
  hasSketches: boolean;
  onDoneDrawing: () => void;
  onClearSketches: () => void;
  alerted?: boolean;
};

/**
 * iOS: one Liquid Glass group, whose neighbouring buttons merge, and which morphs between the normal buttons and the
 * drawing toolbar.
 */
function GlassActionBar({ drawing, hasSketches, onDoneDrawing, onClearSketches, buttons }: Pick<ActionBarProps, 'drawing' | 'hasSketches' | 'onDoneDrawing' | 'onClearSketches'> & { buttons: IconButtonProps[] }) {
  const t = useT();
  return (
    <NativeHost fitWidth colorScheme={overMapScheme}>
      <GlassEffectContainer spacing={space.lg}>
        <HStack spacing={space.sm} modifiers={[animation(Animation.smooth(), drawing)]}>
          {drawing ? [
            <SwiftUIButton key="done" onPress={onDoneDrawing} modifiers={[buttonStyle('glassProminent'), controlSize('large')]}>
              {/* Dark on the light accent: SwiftUI draws a prominent button's label white on any tint. */}
              <SwiftUIText modifiers={[foregroundStyle(colors.card)]}>{t('sketch.done')}</SwiftUIText>
            </SwiftUIButton>,
            ...(hasSketches ? [<SwiftUIButton key="clear" role="destructive" label={t('sketch.clear')} onPress={onClearSketches}
              modifiers={[buttonStyle('glass'), controlSize('large')]} />] : []),
          ] : buttons.map(glassIconButton)}
        </HStack>
      </GlassEffectContainer>
    </NativeHost>
  );
}

/** Bottom bar: the drawing toolbar while drawing, the normal buttons otherwise. */
export default function ActionBar({ drawing, hasSketches, onDoneDrawing, onClearSketches, alerted = false, ...actions }: ActionBarProps) {
  const buttons = useHudButtons({ ...actions, alerted });
  if (Platform.OS === 'ios') {
    return <GlassActionBar drawing={drawing} hasSketches={hasSketches} onDoneDrawing={onDoneDrawing} onClearSketches={onClearSketches} buttons={buttons} />;
  }
  if (drawing) return <DrawingBar hasSketches={hasSketches} onDone={onDoneDrawing} onClear={onClearSketches} />;
  return <View style={overlay.bar}>{buttons.map((button) => <IconButton key={button.label} {...button} />)}</View>;
}
