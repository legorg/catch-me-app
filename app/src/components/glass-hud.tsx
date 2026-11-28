import { HStack, Image as SwiftUIImage, Spacer, Text as SwiftUIText, VStack } from '@expo/ui/swift-ui';
import { accessibilityLabel, font, foregroundStyle, frame, glassEffect, padding } from '@expo/ui/swift-ui/modifiers';
import type { ComponentProps, ReactElement } from 'react';

import { rollingText } from './rolling-number';
import { colors, displaySize, space } from '../styles';

/**
 * iOS's game HUD as SwiftUI: Liquid Glass panels floating over the map, as Apple Maps' overlays. Each piece is a
 * SwiftUI view for a NativeHost; GameHud and ErrorPills put them together.
 */

/** The panels' corner radius, as the system's floating panels. */
const CORNER_RADIUS = 16;

const panel = (tint?: string) => [
  padding({ all: space.md }), frame({ maxWidth: Infinity, alignment: 'leading' }),
  glassEffect({ glass: { variant: 'regular', ...(tint ? { tint } : {}) }, shape: 'roundedRectangle', cornerRadius: CORNER_RADIUS }),
];

/** A quiet line, in the secondary label colour, which glass keeps readable over any map. */
export const glassHint = (text: string, color?: string) => (
  <SwiftUIText key={text} modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(color ?? { type: 'hierarchical', style: 'secondary' })]}>{text}</SwiftUIText>
);

export const glassText = (text: string) => (
  <SwiftUIText key={text} modifiers={[font({ textStyle: 'body' }), foregroundStyle({ type: 'hierarchical', style: 'primary' })]}>{text}</SwiftUIText>
);

/** The HUD's panel: the time to the next reveal at its end, rolling down, and the lines below it. */
export function GlassHudPanel({ reveal, children }: { reveal: { title: string; time: string; seconds: number; label: string } | null; children: ReactElement[] }) {
  return (
    <VStack alignment="leading" spacing={space.xs} modifiers={panel()}>
      {[
        ...(reveal ? [
          <HStack key="reveal">
            <Spacer />
            <VStack alignment="trailing" spacing={0} modifiers={[accessibilityLabel(reveal.label)]}>
              {glassHint(reveal.title)}
              {/* The label colour: the accent is too light on the map's light glass. */}
              {rollingText({ text: reveal.time, value: reveal.seconds, size: displaySize.timer })}
            </VStack>
          </HStack>,
        ] : []),
        ...children,
      ]}
    </VStack>
  );
}

/** Urgent news (a hunter close, outside the playground): glass tinted in the error colour, to be seen at a glance. */
export const glassBanner = (text: string) => (
  <SwiftUIText key={text} modifiers={[font({ textStyle: 'headline' }), foregroundStyle(colors.card), ...panel(colors.error)]}>{text}</SwiftUIText>
);

type Symbol = NonNullable<ComponentProps<typeof SwiftUIImage>['systemName']>;

/**
 * A technical problem (connection, location): a glass pill, with a symbol telling its source, in the system red, as
 * the palette's error colour is made for dark backgrounds and too light on the map's light glass.
 */
export const glassNotice = (symbol: Symbol, text: string) => (
  <HStack key={symbol} spacing={space.sm} modifiers={panel()}>
    <SwiftUIImage systemName={symbol} size={16} color="red" />
    {glassHint(text, 'red')}
  </HStack>
);
