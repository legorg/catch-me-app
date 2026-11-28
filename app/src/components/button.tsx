import { Button as NativeButton } from '@expo/ui';
import { Text as SwiftUIText } from '@expo/ui/swift-ui';
import { controlSize, foregroundStyle, frame } from '@expo/ui/swift-ui/modifiers';
import { Platform } from 'react-native';

import NativeHost from './native-host';
import { inform } from '../confirm';
import { colors, nativeStyles, styles } from '../styles';

type ButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** Why the button is disabled: pressing it then explains this in a system alert instead of doing nothing. */
  disabledReason?: string | null;
  variant?: 'primary' | 'secondary';
  testID?: string;
};

/** Pressing a button that explains why it is disabled shows the reason instead of doing nothing. */
const pressHandler = (label: string, onPress: () => void, reason: string | null) =>
  reason ? () => inform(label, reason) : onPress;

const ios = Platform.OS === 'ios';

/** iOS: the large control size, as iOS's prominent actions; Material's buttons already have their size. */
const iosModifiers = ios ? [controlSize('large')] : undefined;

/**
 * iOS: a label as wide as the button, as SwiftUI draws a button's background around its label only. A filled button's
 * label is dark: SwiftUI draws it white on any tint, unreadable on the light accent (Material derives it, onPrimary).
 */
const iosLabel = (label: string, filled: boolean) => (
  <SwiftUIText modifiers={[frame({ maxWidth: Infinity }), ...(filled ? [foregroundStyle(colors.card)] : [])]}>{label}</SwiftUIText>
);

/** A native full-width button: Material 3 on Android, SwiftUI on iOS; primary is filled, secondary outlined. */
export default function Button({ label, onPress, disabled = false, disabledReason, variant = 'primary', testID }: ButtonProps) {
  const explanation = disabled && disabledReason ? disabledReason : null;
  const explains = explanation !== null;
  return (
    <NativeHost style={styles.nativeButton}>
      <NativeButton
        label={label}
        variant={variant === 'primary' ? 'filled' : 'outlined'}
        // Stays pressable to explain itself, but looks disabled.
        disabled={disabled && !explains}
        style={explains ? nativeStyles.explainingButton : nativeStyles.button}
        modifiers={iosModifiers}
        onPress={pressHandler(label, onPress, explanation)}
        testID={testID}
      >
        {ios ? iosLabel(label, variant === 'primary') : undefined}
      </NativeButton>
    </NativeHost>
  );
}
