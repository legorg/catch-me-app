import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** iOS: the light tick of a changed selection, as iOS's own pickers give; Android keeps its controls' own feedback. */
function selectionTick() {
  if (Platform.OS === 'ios') void Haptics.selectionAsync();
}

/** A selection handler that ticks first. */
export const withSelectionTick = <T>(onSelect: (value: T) => void) => (value: T) => {
  selectionTick();
  onSelect(value);
};
