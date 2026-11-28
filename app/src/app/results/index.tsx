import KeyboardScrollView from '@/components/keyboard-scroll-view';
import ResultLookup from '@/components/result-lookup';

/** Opens a finished game's result by its ID; reached from the home screen's menu. */
export default function ResultLookupScreen() {
  return (
    <KeyboardScrollView>
      <ResultLookup />
    </KeyboardScrollView>
  );
}
