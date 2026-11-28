import { useNativeState } from '@expo/ui/jetpack-compose';
import { useEffect } from 'react';

/**
 * The text of a native text field, kept equal to `value`: typing updates the field natively, and changes made in
 * code (clearing it, normalising what was typed) are pushed into the field.
 */
export function useNativeText(value: string) {
  const text = useNativeState(value);
  useEffect(() => {
    if (text.value !== value) text.set(value);
  }, [text, value]);
  return text;
}
