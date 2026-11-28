import type { BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef } from 'react';

/** The lobby's join codes sheet, opened from the header's menu. */
export function useJoinCodesSheet() {
  const sheet = useRef<BottomSheetMethods>(null);
  const show = () => sheet.current?.present();
  return { sheet, show };
}
