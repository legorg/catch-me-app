import { Slider as ComposeSlider } from '@expo/ui/jetpack-compose';
import { semantics } from '@expo/ui/jetpack-compose/modifiers';
import { Slider as SwiftUISlider } from '@expo/ui/swift-ui';
import { accessibilityLabel, disabled as disabledModifier } from '@expo/ui/swift-ui/modifiers';
import { Platform, Text, View } from 'react-native';

import NativeHost from './native-host';
import { styles as shared, sliderStyles as styles } from '../styles';

type Props = {
  title: string;
  /** Read out instead of the title, e.g. with the unit spelled out. */
  label: string;
  /** The value as shown next to the title. */
  valueText: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  /** Android: no tick marks, for many steps (e.g. every second of a game), which Material would draw one by one. */
  continuous?: boolean;
  testID?: string;
};

/**
 * The native slider may report values between steps while dragging, but the game only knows whole steps:
 * reports the nearest step, and only when it differs from the current value.
 */
const snapTo = (value: number, min: number, step: number, onChange: (value: number) => void) => (raw: number) => {
  const next = min + Math.round((raw - min) / step) * step;
  if (next !== value) onChange(next);
};

/** A titled native slider (Material 3 on Android, SwiftUI on iOS); the value snaps to whole steps. */
export default function Slider({ title, label, valueText, value, min, max, step, onChange, disabled = false, continuous = false, testID }: Props) {
  const onValueChange = snapTo(value, min, step, onChange);
  return (
    // Labelled like the other form fields (e.g. the joker allowances): plain text above the control.
    <View style={shared.gapTiny} testID={testID}>
      <View style={styles.header}>
        <Text style={shared.text}>{title}</Text>
        <Text style={[shared.text, shared.accentText]}>{valueText}</Text>
      </View>
      <NativeHost>
        {Platform.OS === 'android'
          ? <ComposeSlider value={value} min={min} max={max} steps={continuous ? 0 : Math.round((max - min) / step) - 1} enabled={!disabled}
            onValueChange={onValueChange} modifiers={[semantics({ contentDescription: label })]} />
          : <SwiftUISlider value={value} min={min} max={max} step={step} onValueChange={onValueChange}
            modifiers={[disabledModifier(disabled), accessibilityLabel(label)]} />}
      </NativeHost>
    </View>
  );
}
