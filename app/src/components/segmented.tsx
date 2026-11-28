import { SegmentedButton, SingleChoiceSegmentedButtonRow, Text as ComposeText } from '@expo/ui/jetpack-compose';
import { fillMaxWidth } from '@expo/ui/jetpack-compose/modifiers';
import { Picker, Text as SwiftUIText } from '@expo/ui/swift-ui';
import { accessibilityLabel as accessibilityLabelModifier, disabled as disabledModifier, pickerStyle, tag } from '@expo/ui/swift-ui/modifiers';
import { Platform } from 'react-native';

import NativeHost from './native-host';
import { withSelectionTick } from '../haptics';

type SegmentedOption<T extends string | number> = { value: T; label: string };

type Props<T extends string | number> = {
  options: SegmentedOption<T>[];
  selected: T;
  onChange: (value: T) => void;
  /** Read out for the whole control, e.g. what is being chosen. */
  accessibilityLabel: string;
  disabled?: boolean;
};

/** A native single choice from a few options: Material 3 segmented buttons on Android, a segmented picker on iOS. */
export default function Segmented<T extends string | number>({ options, selected, onChange, accessibilityLabel, disabled = false }: Props<T>) {
  return (
    <NativeHost>
      {Platform.OS === 'android' ? (
        <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
          {options.map(({ value, label }) => (
            <SegmentedButton key={value} selected={value === selected} enabled={!disabled} onClick={() => onChange(value)}>
              <SegmentedButton.Label><ComposeText>{label}</ComposeText></SegmentedButton.Label>
            </SegmentedButton>
          ))}
        </SingleChoiceSegmentedButtonRow>
      ) : (
        <Picker<T> selection={selected} onSelectionChange={withSelectionTick(onChange)}
          modifiers={[pickerStyle('segmented'), disabledModifier(disabled), accessibilityLabelModifier(accessibilityLabel)]}>
          {options.map(({ value, label }) => <SwiftUIText key={value} modifiers={[tag(value)]}>{label}</SwiftUIText>)}
        </Picker>
      )}
    </NativeHost>
  );
}
