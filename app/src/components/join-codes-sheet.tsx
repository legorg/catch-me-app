import { BottomSheetModal, BottomSheetView, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import type { RefObject } from 'react';

import type { JoinCodes as Codes } from '@/api/types';
import JoinCodes from '@/components/join-codes';
import { sheetStyles } from '@/styles';

/** The join codes with their share buttons in a native bottom sheet; it can be swiped down, and fits its content. */
export default function JoinCodesSheet({ sheet, codes }: { sheet: RefObject<BottomSheetMethods | null>; codes: Codes }) {
  return (
    <BottomSheetModal ref={sheet} backgroundStyle={sheetStyles.background} enablePanDownToClose>
      <BottomSheetView style={sheetStyles.content}>
        <JoinCodes codes={codes} />
      </BottomSheetView>
    </BottomSheetModal>
  );
}
