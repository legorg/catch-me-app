import { FilledTonalIconButton, Icon, Row } from '@expo/ui/jetpack-compose';
import { Stepper as SwiftUIStepper } from '@expo/ui/swift-ui';
import { accessibilityLabel, disabled as disabledModifier, labelsHidden } from '@expo/ui/swift-ui/modifiers';
import { Platform, Text, View } from 'react-native';

import NativeHost from './native-host';
import { withSelectionTick } from '../haptics';
import { useT } from '../i18n';
import { formStyles, space, styles } from '../styles';

const REMOVE_ICON = require('../../assets/icons/remove.xml');
const ADD_ICON = require('../../assets/icons/add.xml');

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  disabled?: boolean;
};

/**
 * A settings row: the label, the value, and a native stepper at its end. iOS: SwiftUI's stepper; Android: Material
 * has none, so two tonal icon buttons, one less and one more.
 */
export default function Stepper({ label, value, min, max, onChange, disabled = false }: Props) {
  const t = useT();
  return (
    <View style={formStyles.inlineRow}>
      <Text style={[styles.text, styles.flex]}>{label}</Text>
      <Text style={[styles.text, value > min ? styles.accentText : styles.dimmed]}>{value}</Text>
      <NativeHost fitWidth>
        {Platform.OS === 'android' ? (
          <Row horizontalArrangement={{ spacedBy: space.xs }}>
            <FilledTonalIconButton enabled={!disabled && value > min} onClick={() => onChange(value - 1)}>
              <Icon source={REMOVE_ICON} contentDescription={t('common.less', { label })} />
            </FilledTonalIconButton>
            <FilledTonalIconButton enabled={!disabled && value < max} onClick={() => onChange(value + 1)}>
              <Icon source={ADD_ICON} contentDescription={t('common.more', { label })} />
            </FilledTonalIconButton>
          </Row>
        ) : (
          <SwiftUIStepper label={label} value={value} min={min} max={max} step={1} onValueChange={withSelectionTick(onChange)}
            modifiers={[labelsHidden(), disabledModifier(disabled), accessibilityLabel(label)]} />
        )}
      </NativeHost>
    </View>
  );
}
