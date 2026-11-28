import { BottomSheetModal, type BottomSheetMethods } from '@expo/ui/community/bottom-sheet';
import type { RefObject } from 'react';
import { ScrollView, Text } from 'react-native';

import type { TimelineEvent } from '@/api/types';
import FormSection from '@/components/form-section';
import { TimelineEntry } from '@/components/timeline-entries';
import { useT } from '@/i18n';
import { sheetStyles, styles } from '@/styles';
import { timelineKey } from '@/timeline';

/** Like the other game sheets: half the screen keeps the map in view, dragged up it gets almost all of it. */
const SNAP_POINTS = ['50%', '92%'];

/** The game's events for spectators, newest first, in a native bottom sheet: a form row per event. */
export default function TimelineSheet({ sheet, events, loaded, onDismiss }: {
  sheet: RefObject<BottomSheetMethods | null>;
  /** Newest first. */
  events: TimelineEvent[];
  loaded: boolean;
  onDismiss: () => void;
}) {
  const t = useT();
  return (
    <BottomSheetModal ref={sheet} backgroundStyle={sheetStyles.background} snapPoints={SNAP_POINTS} enablePanDownToClose onDismiss={onDismiss}>
      <ScrollView contentContainerStyle={styles.content}>
        <FormSection title={t('timeline.title')}>
          {!loaded && <Text style={styles.hint}>{t('timeline.loading')}</Text>}
          {loaded && events.length === 0 && <Text style={styles.hint}>{t('timeline.empty')}</Text>}
          {loaded && events.map((event) => <TimelineEntry key={timelineKey(event)} event={event} />)}
        </FormSection>
      </ScrollView>
    </BottomSheetModal>
  );
}
