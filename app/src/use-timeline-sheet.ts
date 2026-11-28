import type { BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef, useState } from 'react';

/** The spectators' timeline sheet; `open` lets the timeline poll only while it is shown (see useTimeline). */
export function useTimelineSheet() {
  const sheet = useRef<BottomSheetMethods>(null);
  const [open, setOpen] = useState(false);
  const show = () => {
    setOpen(true);
    sheet.current?.present();
  };
  const dismissed = () => setOpen(false);
  return { sheet, open, show, dismissed };
}
