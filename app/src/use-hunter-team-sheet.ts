import type { BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef } from 'react';

/**
 * The sheet for founding a new hunter team, opened from the team list; creating closes it. A failed request shows
 * the lobby's error and keeps the typed name, so reopening the sheet can try again.
 */
export function useHunterTeamSheet(onCreate: () => void) {
  const sheet = useRef<BottomSheetMethods>(null);
  const show = () => sheet.current?.present();
  const create = () => {
    onCreate();
    sheet.current?.dismiss();
  };
  return { sheet, show, create };
}
