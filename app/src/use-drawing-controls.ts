import type { useSketching } from '@/use-sketching';

/** Drawing mode of the game screen; starting or stopping it clears a sketching error. */
export function useDrawingControls(sketching: ReturnType<typeof useSketching>) {
  const startDrawing = () => {
    sketching.setDrawing(true);
    sketching.clearError();
  };
  const stopDrawing = () => {
    sketching.setDrawing(false);
    sketching.clearError();
  };
  return { startDrawing, stopDrawing };
}
