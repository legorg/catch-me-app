import { Text } from 'react-native';

import type { TimelineEvent } from '@/api/types';
import { clockTime } from '@/lobby';
import { styles } from '@/styles';
import { timelineText } from '@/timeline';

/** One event: clock time and what happened. */
export function TimelineEntry({ event }: { event: TimelineEvent }) {
  return (
    <Text style={styles.text} testID={`timeline-${event.kind}`}>
      <Text style={styles.hint}>{clockTime(event.at)} · </Text>
      {timelineText(event)}
    </Text>
  );
}
