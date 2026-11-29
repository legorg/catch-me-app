import { useEffect, useState } from 'react';

import { iconFontLoaded } from './icon-font';

/** After the marker's views are laid out and its glyphs can be drawn: long enough for them to be drawn once. */
const SETTLE_MS = 500;

/**
 * Whether a custom map marker should still track its view: Google Maps draws such a marker as a bitmap, and one
 * taken too early has the wrong size (so the anchor, e.g. a pin's tip, misses the coordinate) or misses an icon
 * glyph. Tracking until the marker's view is laid out and the icon font has loaded, then a moment longer, and only
 * then freezing the bitmap, keeps both right and the map smooth with many markers. Pass `onLayout` to the
 * marker's outermost view.
 */
export function useMarkerSnapshot() {
  const [laidOut, setLaidOut] = useState(false);
  const [fontReady, setFontReady] = useState(false);
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    let mounted = true;
    void iconFontLoaded.then(() => {
      if (mounted) setFontReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    if (!laidOut || !fontReady) return;
    const timer = setTimeout(() => setTracking(false), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [laidOut, fontReady]);
  return { tracking, onLayout: () => setLaidOut(true) };
}
