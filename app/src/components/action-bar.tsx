import { Ionicons } from '@expo/vector-icons';
import { MenuView, type NativeActionEvent } from '@expo/ui/community/menu';
import { Button as SwiftUIButton, GlassEffectContainer, HStack, Image as SwiftUIImage, Menu, Text as SwiftUIText } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier, accessibilityLabel, animation, Animation, buttonStyle, controlSize, disabled as disabledModifier, foregroundStyle, frame, glassEffect, tint,
} from '@expo/ui/swift-ui/modifiers';
import type { ComponentProps } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import IconButton, { glassIconButton, type IconButtonProps } from '@/components/icon-button';
import NativeHost from '@/components/native-host';
import { useT } from '@/i18n';
import { colors, overMapScheme, overlay, space, styles } from '@/styles';

type Symbol = NonNullable<ComponentProps<typeof SwiftUIImage>['systemName']>;

/** iOS: the "more" button's circle, as large as the glass icon buttons beside it. */
const MORE_SIZE = 48;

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

/** One entry of the "more" menu: the rarely needed actions. */
type MenuItem = { id: string; title: string; symbol: Symbol; onPress: () => void; destructive?: boolean; disabled?: boolean };

/**
 * The buttons that stay in view (the jokers, and a runner's one key action: reaching the destination near it,
 * otherwise being caught) and the rest in the "more" menu: the info, drawing, the timeline, and being caught while
 * the destination's flag takes its place.
 */
function useHudActions({ canSketch, onJokers, onInfo, onDraw, catchAction, finishAction, onTimeline, alerted }: HudActionsProps) {
  const t = useT();
  const buttons: (IconButtonProps | false | undefined)[] = [
    onJokers && { icon: 'flash-outline', symbol: 'bolt', label: t('joker.button'), onPress: onJokers, testID: 'game-jokers' },
    finishAction ? {
      icon: 'flag-outline', symbol: 'flag.checkered', label: t(finishAction.busy ? 'finish.sending' : 'finish.button'), testID: 'game-finish',
      disabled: finishAction.disabled, busy: finishAction.busy, attention: true, onPress: finishAction.onPress,
    } : catchAction && {
      icon: 'hand-left-outline', symbol: 'hand.raised', label: t(catchAction.busy ? 'catch.sending' : 'catch.button'), testID: 'game-catch',
      disabled: catchAction.disabled, busy: catchAction.busy, attention: alerted, onPress: catchAction.onPress,
    },
  ];
  const menu: (MenuItem | false | undefined)[] = [
    { id: 'info', title: t('game.info'), symbol: 'info.circle', onPress: onInfo },
    onTimeline && { id: 'timeline', title: t('timeline.open'), symbol: 'list.bullet', onPress: onTimeline },
    canSketch && { id: 'draw', title: t('sketch.draw'), symbol: 'pencil.tip', onPress: onDraw },
    !!finishAction && catchAction && {
      id: 'catch', title: t('catch.button'), symbol: 'hand.raised', destructive: true, disabled: catchAction.disabled, onPress: catchAction.onPress,
    },
  ];
  const items = menu.filter((item): item is MenuItem => !!item);
  const onMenuAction = ({ nativeEvent: { event } }: NativeActionEvent) => items.find((item) => item.id === event)?.onPress();
  return { buttons: buttons.filter((button): button is IconButtonProps => !!button), items, onMenuAction };
}

type ActionBarProps = Omit<HudActionsProps, 'alerted'> & {
  drawing: boolean;
  hasSketches: boolean;
  onDoneDrawing: () => void;
  onClearSketches: () => void;
  alerted?: boolean;
};

/** iOS: the "more" button, a glass circle like its neighbours, opening a native menu. */
function glassMoreMenu(items: MenuItem[], label: string) {
  return (
    // The label colour, as the glass icon buttons beside it, not the host's gold tint, which a menu gives its label.
    <Menu key="more" modifiers={[tint('primary'), accessibilityLabel(label), accessibilityIdentifier('game-more')]} label={
      <SwiftUIImage systemName="ellipsis" size={20} modifiers={[
        frame({ width: MORE_SIZE, height: MORE_SIZE }), foregroundStyle({ type: 'hierarchical', style: 'primary' }),
        glassEffect({ glass: { variant: 'regular', interactive: true }, shape: 'circle' }),
      ]} />
    }>
      {items.map(({ id, title, symbol, onPress, destructive, disabled }) => (
        <SwiftUIButton key={id} label={title} systemImage={symbol} role={destructive ? 'destructive' : undefined} onPress={onPress}
          modifiers={[disabledModifier(!!disabled)]} />
      ))}
    </Menu>
  );
}

/**
 * iOS: one Liquid Glass group, whose neighbouring buttons merge, and which morphs between the normal buttons and the
 * drawing toolbar.
 */
function GlassActionBar({ drawing, hasSketches, onDoneDrawing, onClearSketches, buttons, items }: Pick<ActionBarProps, 'drawing' | 'hasSketches' | 'onDoneDrawing' | 'onClearSketches'> & { buttons: IconButtonProps[]; items: MenuItem[] }) {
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
          ] : [...buttons.map(glassIconButton), glassMoreMenu(items, t('game.more'))]}
        </HStack>
      </GlassEffectContainer>
    </NativeHost>
  );
}

/** Android: the "more" button, a surface like its neighbours, opening the platform's popup menu. */
function MaterialMoreMenu({ items, onAction }: { items: MenuItem[]; onAction: (event: NativeActionEvent) => void }) {
  const t = useT();
  return (
    <MenuView onPressAction={onAction} actions={items.map(({ id, title, destructive, disabled }) => ({ id, title, attributes: { destructive, disabled } }))}>
      <View accessible accessibilityRole="button" accessibilityLabel={t('game.more')} style={overlay.icon} testID="game-more">
        <Ionicons name="ellipsis-horizontal" size={22} color={colors.accent} />
      </View>
    </MenuView>
  );
}

/** Bottom bar: the drawing toolbar while drawing, otherwise the few buttons in view and the "more" menu. */
export default function ActionBar({ drawing, hasSketches, onDoneDrawing, onClearSketches, alerted = false, ...actions }: ActionBarProps) {
  const { buttons, items, onMenuAction } = useHudActions({ ...actions, alerted });
  if (Platform.OS === 'ios') {
    return <GlassActionBar drawing={drawing} hasSketches={hasSketches} onDoneDrawing={onDoneDrawing} onClearSketches={onClearSketches} buttons={buttons} items={items} />;
  }
  if (drawing) return <DrawingBar hasSketches={hasSketches} onDone={onDoneDrawing} onClear={onClearSketches} />;
  return (
    <View style={overlay.bar}>
      {buttons.map((button) => <IconButton key={button.label} {...button} />)}
      <MaterialMoreMenu items={items} onAction={onMenuAction} />
    </View>
  );
}
