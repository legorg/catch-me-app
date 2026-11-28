import { Text } from 'react-native';

import type { Coordinates, Playground } from '@/api/types';
import type { FullscreenMapProps } from '@/components/fullscreen-map';
import FormSection from '@/components/form-section';
import Segmented from '@/components/segmented';
import { useT } from '@/i18n';
import { ROUTE_COLORS, ROUTE_PIN_COLOR } from '@/lobby';
import { noop } from '@/press';
import { rowCells } from '@/playground';
import { styles } from '@/styles';
import type { RouteMode, RoutePoints } from '@/use-create-game';

const MODES: RouteMode[] = ['generated', 'chosen'];

/**
 * The route screen's map: the playground with the edge rows the route's start and stop lie in, in both modes, so the
 * map shows where the server picks them too; while choosing the route also the chosen points, with taps setting them.
 */
export function routeChoiceMap({ mode, playground, points, onTap, disabled, titles }: {
  mode: RouteMode;
  playground: Playground | null;
  points: RoutePoints;
  onTap: (point: Coordinates) => void;
  disabled: boolean;
  titles: { start: string; stop: string };
}): FullscreenMapProps {
  const base = { playground, editable: false, onSelect: noop, alignToGrid: true };
  if (!playground) return base;
  const highlights = [
    ...rowCells(playground, playground.rows).map((cell) => ({ cell, title: titles.start, color: ROUTE_COLORS.start })),
    ...rowCells(playground, 1).map((cell) => ({ cell, title: titles.stop, color: ROUTE_COLORS.target })),
  ];
  if (mode !== 'chosen') return { ...base, highlights };
  const markers = (['start', 'stop'] as const).flatMap((which) => {
    const point = points[which];
    if (!point) return [];
    return [{ id: `chosen-${which}-${point.latitude}-${point.longitude}`, coordinate: point, title: titles[which], description: titles[which], color: ROUTE_PIN_COLOR }];
  });
  return { ...base, onTap: disabled ? noop : onTap, highlights, markers };
}

/** The map refits (and turns to the grid) only when it is resized, so it remounts when the grid moves or turns. */
export function routeChoiceMapKey(playground: Playground | null): string {
  return playground
    ? `${playground.center.latitude},${playground.center.longitude},${playground.rows},${playground.cellSizeMeters},${playground.rotationDegrees}`
    : 'none';
}

/** Choosing whether the server generates the route or the creator taps start and stop on the screen's map. */
export default function RouteChoiceCard({ mode, onModeChange, playground, points, tapMissed, disabled }: {
  mode: RouteMode;
  onModeChange: (mode: RouteMode) => void;
  playground: Playground | null;
  points: RoutePoints;
  tapMissed: boolean;
  disabled: boolean;
}) {
  const t = useT();
  return (
    // The footer explains the chosen mode: where the server picks, or where to tap on the map above.
    <FormSection title={t('create.route')}
      footer={mode === 'generated' ? t('create.routeGeneratedHint') : playground ? t('create.routeTap') : undefined}>
      <Segmented
        options={MODES.map((value) => ({ value, label: t(value === 'generated' ? 'create.routeGenerated' : 'create.routeChosen') }))}
        selected={mode} onChange={onModeChange} accessibilityLabel={t('create.route')} disabled={disabled} />
      {mode === 'chosen' && tapMissed && <Text style={[styles.text, styles.error]}>{t('create.routeTapEdge')}</Text>}
    </FormSection>
  );
}

