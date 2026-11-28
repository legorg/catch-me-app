import type { BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import { useRef } from 'react';

/** The map type sheet, opened by the map control; choosing a type closes it. */
export function useMapTypeSheet<T>(onChange: (mapType: T) => void) {
  const sheet = useRef<BottomSheetMethods>(null);
  const show = () => sheet.current?.present();
  const choose = (mapType: T) => {
    onChange(mapType);
    sheet.current?.dismiss();
  };
  return { sheet, show, choose };
}
