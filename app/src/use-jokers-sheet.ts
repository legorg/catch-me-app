import type { BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef, useState } from 'react';

import type { JokerView } from '@/components/joker-list';

/** The jokers sheet over the game screen, opened from the action bar; it always opens on the list of jokers. */
export function useJokersSheet() {
  const sheet = useRef<BottomSheetMethods>(null);
  const [view, setView] = useState<JokerView>(null);
  const show = () => sheet.current?.present();
  const dismissed = () => setView(null);
  return { sheet, show, view, setView, dismissed };
}
