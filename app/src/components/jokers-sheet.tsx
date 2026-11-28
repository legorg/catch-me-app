import { BottomSheetModal, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import type { RefObject } from 'react';

import type { JokerRequest } from '@/api/client';
import type { GameStateResponse } from '@/api/types';
import JokerList, { type JokerView } from '@/components/joker-list';
import { sheetStyles } from '@/styles';

/** Half the screen keeps the map above in view; dragged up, the list gets almost all of it. */
const SNAP_POINTS = ['50%', '92%'];

/**
 * The jokers in a native bottom sheet over the game screen, so the map stays in view; swiped down, it closes.
 * It shows the list or one joker in detail (`view`); closing it returns to the list.
 */
export default function JokersSheet({ sheet, state, error, onUse, view, onView, onDismiss }: {
  sheet: RefObject<BottomSheetMethods | null>;
  state: GameStateResponse;
  error: string;
  onUse: (joker: JokerRequest) => Promise<void>;
  view: JokerView;
  onView: (view: JokerView) => void;
  onDismiss: () => void;
}) {
  return (
    <BottomSheetModal ref={sheet} backgroundStyle={sheetStyles.background} snapPoints={SNAP_POINTS} enablePanDownToClose onDismiss={onDismiss}>
      <JokerList state={state} error={error} onUse={onUse} view={view} onView={onView} />
    </BottomSheetModal>
  );
}
