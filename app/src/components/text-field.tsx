import { OutlinedTextField, Text } from '@expo/ui/jetpack-compose';
import { fillMaxWidth, testID as testIDModifier } from '@expo/ui/jetpack-compose/modifiers';
import { TextField as SwiftUITextField } from '@expo/ui/swift-ui';
import {
  accessibilityIdentifier, accessibilityLabel, autocorrectionDisabled, disabled, keyboardType as keyboardTypeModifier,
  textFieldStyle, textInputAutocapitalization,
} from '@expo/ui/swift-ui/modifiers';
import { Platform } from 'react-native';

import NativeHost from './native-host';
import { useNativeText } from '../use-native-text';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  /** Shown in the empty field (the floating label on Android) and read out. */
  label: string;
  editable?: boolean;
  keyboard?: 'text' | 'number' | 'decimal';
  /** Whether the keyboard starts words with capitals; off for codes and IDs. */
  capitalize?: boolean;
  maxLength?: number;
  testID?: string;
};

const ANDROID_KEYBOARD = { text: 'text', number: 'number', decimal: 'decimal' } as const;
const IOS_KEYBOARD = { text: 'default', number: 'numeric', decimal: 'decimal-pad' } as const;

/**
 * A native single-line text field: Material 3 outlined on Android; on iOS a plain SwiftUI field, as in a native form,
 * where the row it sits in is the field.
 */
export default function TextField({ value, onChangeText, label, editable = true, keyboard = 'text', capitalize = true, maxLength, testID }: Props) {
  const text = useNativeText(value);
  return (
    <NativeHost>
      {Platform.OS === 'android' ? (
        <OutlinedTextField value={text} onValueChange={onChangeText} enabled={editable} singleLine maxLength={maxLength}
          keyboardOptions={{ keyboardType: ANDROID_KEYBOARD[keyboard], capitalization: capitalize ? 'sentences' : 'none', autoCorrectEnabled: false }}
          modifiers={[fillMaxWidth(), ...(testID ? [testIDModifier(testID)] : [])]}>
          <OutlinedTextField.Label><Text>{label}</Text></OutlinedTextField.Label>
        </OutlinedTextField>
      ) : (
        <SwiftUITextField text={text} onTextChange={onChangeText} placeholder={label} maxLength={maxLength}
          modifiers={[
            textFieldStyle('plain'), keyboardTypeModifier(IOS_KEYBOARD[keyboard]), autocorrectionDisabled(),
            textInputAutocapitalization(capitalize ? 'sentences' : 'never'), disabled(!editable), accessibilityLabel(label),
            ...(testID ? [accessibilityIdentifier(testID)] : []),
          ]} />
      )}
    </NativeHost>
  );
}
