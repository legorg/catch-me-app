import type { BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef } from 'react';

/** The game info sheet, opened from the action bar's info button. */
export function useInfoSheet() {
  const sheet = useRef<BottomSheetMethods>(null);
  const show = () => sheet.current?.present();
  return { sheet, show };
}
