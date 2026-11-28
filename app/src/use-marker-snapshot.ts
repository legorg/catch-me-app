import { useEffect, useState } from 'react';

/** Long enough for a marker's views, and an icon font's glyph, to be drawn once. */
const SETTLE_MS = 500;

/**
 * Whether a custom map marker should still track its view: Google Maps draws such a marker as a bitmap, and one
 * taken at the first frame can miss what was not drawn yet (e.g. an icon glyph). Tracking for a moment after mounting,
 * then freezing the bitmap, keeps the map smooth with many markers.
 */
export function useMarkerSnapshot() {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setTracking(false), SETTLE_MS);
    return () => clearTimeout(timer);
  }, []);
  return tracking;
}
