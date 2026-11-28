import { Text, View } from 'react-native';

import TextField from '@/components/text-field';
import { styles } from '@/styles';

/** Card for entering one game setting as a number, with a hint and its validation error. */
export default function SettingCard({ title, label, hint, value, onChange, editable, error, keyboard = 'number', maxLength = 3 }: {
  title: string;
  label: string;
  hint: string;
  value: string;
  onChange: (text: string) => void;
  editable: boolean;
  error: string;
  keyboard?: 'number' | 'decimal';
  maxLength?: number;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{title}</Text>
      <TextField label={label} value={value} onChangeText={onChange} editable={editable} keyboard={keyboard} capitalize={false} maxLength={maxLength} />
      <Text style={styles.hint}>{hint}</Text>
      {!!error && <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{error}</Text>}
    </View>
  );
}
