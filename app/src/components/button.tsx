import { Button as NativeButton } from '@expo/ui';

import NativeHost from './native-host';
import { inform } from '../confirm';
import { nativeStyles, styles } from '../styles';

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
        onPress={pressHandler(label, onPress, explanation)}
        testID={testID}
      />
    </NativeHost>
  );
}
