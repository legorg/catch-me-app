import { Ionicons } from '@expo/vector-icons';
import { Button as SwiftUIButton, Image as SwiftUIImage } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier, accessibilityLabel, buttonBorderShape, buttonStyle, controlSize, disabled as disabledModifier,
  foregroundStyle, frame, rotationEffect, symbolEffect, tint,
} from '@expo/ui/swift-ui/modifiers';
import type { ComponentProps } from 'react';
import { Platform, Pressable, type StyleProp, type ViewStyle } from 'react-native';

import NativeHost from './native-host';
import { colors, dynamicStyles, overMapScheme, overlay, styles } from '../styles';

type Symbol = NonNullable<ComponentProps<typeof SwiftUIImage>['systemName']>;

export type IconButtonProps = {
  /** Android's icon. */
  icon: keyof typeof Ionicons.glyphMap;
  /** iOS's icon: an SF Symbol. */
  symbol: Symbol;
  label: string;
  onPress: () => void;
  /** Android: the icon's size. */
  size?: number;
  /** A colour that means something, e.g. the red north arrow; otherwise Android's accent and iOS's label colour. */
  color?: string;
  disabled?: boolean;
  /** Sending: on iOS the symbol pulses. */
  busy?: boolean;
  /** Asks to be pressed (e.g. the finish flag once the target is reached): on iOS the symbol breathes. */
  attention?: boolean;
  /** Turns the icon, in degrees clockwise, e.g. the north arrow against the map. */
  rotation?: number;
  /** Where the button sits, e.g. absolutely in a corner of the map. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** iOS: the symbol's size inside the glass circle, so every button is the same size whatever its symbol. */
export const SYMBOL_SIZE = 20;

/**
 * iOS: a circular Liquid Glass button with an SF Symbol, as SwiftUI, for use inside a SwiftUI view (e.g. the
 * action bar's GlassEffectContainer, where neighbouring buttons merge); IconButton hosts one on its own.
 */
export function glassIconButton({ symbol, label, onPress, color, disabled = false, busy = false, attention = false, rotation, testID }: IconButtonProps) {
  const effect = busy ? [symbolEffect({ effect: 'pulse' })] : attention ? [symbolEffect({ effect: 'breathe', style: 'pulse' })] : [];
  return (
    <SwiftUIButton key={label} onPress={onPress} modifiers={[
      // The label colour, not the host's gold tint, which a glass button gives its content: too light on light glass.
      buttonStyle('glass'), tint('primary'), buttonBorderShape('circle'), controlSize('large'), disabledModifier(disabled), accessibilityLabel(label),
      ...(testID ? [accessibilityIdentifier(testID)] : []),
    ]}>
      <SwiftUIImage systemName={symbol} size={SYMBOL_SIZE} modifiers={[
        frame({ width: SYMBOL_SIZE + 4, height: SYMBOL_SIZE + 4 }), foregroundStyle(color ?? { type: 'hierarchical', style: 'primary' }),
        ...(rotation ? [rotationEffect(rotation)] : []), ...effect,
      ]} />
    </SwiftUIButton>
  );
}

/** A round icon button floating over the map or the game: Liquid Glass with an SF Symbol on iOS, a Material surface on Android. */
export default function IconButton(props: IconButtonProps) {
  const { icon, label, onPress, size = 22, color = colors.accent, disabled = false, busy = false, rotation, style, testID } = props;
  if (Platform.OS === 'ios') return <NativeHost fitWidth colorScheme={overMapScheme} style={style}>{glassIconButton(props)}</NativeHost>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy, disabled }} disabled={disabled} onPress={onPress}
      style={[overlay.icon, style, disabled && styles.dimmed]} testID={testID}>
      <Ionicons name={icon} size={size} color={color} style={rotation ? dynamicStyles.rotated(rotation) : undefined} />
    </Pressable>
  );
}
