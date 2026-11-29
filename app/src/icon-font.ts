import { Ionicons } from '@expo/vector-icons';

/**
 * The icon font, loading from the app's start: vector icons would load it only once the first icon renders, and a
 * map marker's bitmap taken before that misses its glyph for good. Resolves also when loading fails, so nothing
 * waits forever.
 */
export const iconFontLoaded: Promise<void> = Ionicons.loadFont().catch(() => undefined);
