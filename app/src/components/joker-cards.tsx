import { Box, Card, Column, FlowRow, Icon, LinearWavyProgressIndicator, Row, Text as ComposeText } from '@expo/ui/jetpack-compose';
import { background, clickable, clip, fillMaxHeight, fillMaxWidth, height, paddingAll, Shapes, size, testID } from '@expo/ui/jetpack-compose/modifiers';
import { Gauge, Grid, HStack, Image as SwiftUIImage, Spacer, Text as SwiftUIText, VStack } from '@expo/ui/swift-ui';
import {
  accessibilityAddTraits, accessibilityElement, accessibilityIdentifier, accessibilityLabel, font, foregroundStyle, frame, gaugeStyle, glassEffect, lineLimit, onTapGesture,
  opacity, padding, symbolEffect, tint,
} from '@expo/ui/swift-ui/modifiers';
import type { ComponentProps } from 'react';
import { Platform, type ImageSourcePropType } from 'react-native';

import NativeHost from './native-host';
import { rollingText } from './rolling-number';
import { colors, nativeStyles, space } from '../styles';

type Symbol = NonNullable<ComponentProps<typeof SwiftUIImage>['systemName']>;
type MaterialShape = (typeof Shapes.Material)[keyof typeof Shapes.Material];

/** One card: a joker, or for runners their zone alerts or who located them. */
export type JokerCard<K extends string = string> = {
  key: K;
  title: string;
  /** iOS's icon: an SF Symbol. */
  symbol: Symbol;
  /** Android's icon, on a Material 3 expressive shape of its own. */
  icon: ImageSourcePropType;
  shape: MaterialShape;
  /** The big number: uses left of the allowance, or for a passive card how often it happened (no `max`). */
  count: { value: number; max?: number };
  /** A word or two on whether it can be used now, e.g. "Ready" or "Used up". */
  status: string;
  /** Can be used right now: the icon comes alive. */
  ready: boolean;
  /** Off in this game or used up: the card is dimmed. */
  spent: boolean;
};

/** iOS: the glass cards' corners. */
const CORNER_RADIUS = 24;

/**
 * Android: Material's card shape (ShapeDefaults.Medium), which a Card's outline always follows; the clip for the
 * ripple must match it, or it cuts the outline off at the corners.
 */
const MATERIAL_CARD_RADIUS = 12;

/** iOS: the cards' heights, the same for every card: small in the grid, larger at the head of a joker's details. */
const GRID_HEIGHT = 140;
const OPEN_HEIGHT = 180;

/** Android: about half the width, with room for the gap between two cards. */
const HALF = 0.48;

/** Android: the grid cards' height, the same for every card: room for the icon, a two-line title and the status. */
const ANDROID_GRID_HEIGHT = 168;

const countText = ({ value, max }: JokerCard['count']) => (max === undefined ? String(value) : `${value}/${max}`);

const cardLabel = (card: JokerCard) => `${card.title}, ${card.status}, ${countText(card.count)}`;

/** iOS: the uses left as a capacity ring with the number rolling down inside, or a plain number for passive cards. */
function iosCount(count: JokerCard['count'], open: boolean) {
  const number = rollingText({ text: String(count.value), value: count.value, size: count.max === undefined ? (open ? 44 : 30) : open ? 20 : 15 });
  if (count.max === undefined) return number;
  return (
    <Gauge value={count.value} min={0} max={Math.max(count.max, 1)} currentValueLabel={number}
      modifiers={[gaugeStyle('circularCapacity'), tint(colors.accent), ...(open ? [] : [frame({ width: 44, height: 44 })])]} />
  );
}

/** iOS: a Liquid Glass card, tinted in the accent while the joker is ready, with its symbol breathing. */
function iosCard<K extends string>(card: JokerCard<K>, onOpen?: (key: K) => void) {
  const open = !onOpen;
  return (
    <VStack key={card.key} alignment="leading" spacing={space.xs} modifiers={[
      padding({ all: open ? space.xl : space.lg }), frame({ height: open ? OPEN_HEIGHT : GRID_HEIGHT }), frame({ maxWidth: Infinity, alignment: 'topLeading' }),
      glassEffect({ glass: { variant: 'regular', ...(card.ready ? { tint: `${colors.accent.slice(0, 7)}33` } : {}) }, shape: 'roundedRectangle', cornerRadius: CORNER_RADIUS }),
      accessibilityElement('combine'), accessibilityLabel(cardLabel(card)),
      accessibilityIdentifier(`joker-${open ? 'detail' : 'card'}-${card.key}`),
      ...(onOpen ? [onTapGesture(() => onOpen(card.key)), accessibilityAddTraits(['isButton'])] : []),
    ]}>
      <HStack alignment="top" modifiers={card.spent ? [opacity(0.45)] : []}>
        <SwiftUIImage systemName={card.symbol} size={open ? 48 : 32} color={colors.accent}
          modifiers={card.ready ? [symbolEffect({ effect: 'breathe', style: 'pulse' })] : []} />
        <Spacer />
        {iosCount(card.count, open)}
      </HStack>
      <Spacer />
      <SwiftUIText modifiers={[font({ textStyle: open ? 'title' : 'headline', weight: 'bold', design: 'rounded' }), lineLimit(2)]}>{card.title}</SwiftUIText>
      <SwiftUIText modifiers={[
        font({ textStyle: open ? 'subheadline' : 'footnote' }), lineLimit(1),
        foregroundStyle(card.ready ? colors.accent : { type: 'hierarchical', style: 'secondary' }),
      ]}>{card.status}</SwiftUIText>
    </VStack>
  );
}

/** Android: a Material card with the icon on its expressive shape and the uses left; open, larger with a wavy bar. */
function androidCard<K extends string>(card: JokerCard<K>, onOpen?: (key: K) => void) {
  const open = !onOpen;
  const { count } = card;
  const iconSize = open ? 64 : 44;
  return (
    <Card key={card.key} colors={{ containerColor: card.ready ? colors.card : colors.background }}
      border={card.ready ? undefined : { width: 1, color: colors.placeholder }}
      modifiers={[
        testID(`joker-${open ? 'detail' : 'card'}-${card.key}`),
        fillMaxWidth(open ? 1 : HALF), ...(open ? [] : [height(ANDROID_GRID_HEIGHT)]), clip(Shapes.RoundedCorner(MATERIAL_CARD_RADIUS)),
        ...(onOpen ? [clickable(() => onOpen(card.key))] : []),
      ]}>
      {/* In the grid, the title and status sit at the bottom, whatever the title's length. */}
      <Column verticalArrangement={open ? { spacedBy: space.sm } : 'spaceBetween'}
        modifiers={[paddingAll(open ? space.xl : space.lg), fillMaxWidth(), ...(open ? [] : [fillMaxHeight()])]}>
        <Row horizontalArrangement="spaceBetween" verticalAlignment="center" modifiers={[fillMaxWidth()]}>
          <Box contentAlignment="center" modifiers={[size(iconSize, iconSize), clip(card.shape), background(card.spent ? colors.placeholder : colors.accent)]}>
            <Icon source={card.icon} size={iconSize / 2} tint={colors.background} />
          </Box>
          <ComposeText style={nativeStyles.jokerCount} color={card.spent ? colors.hint : colors.text}
            modifiers={[testID(`joker-count-${card.key}`)]}>{countText(count)}</ComposeText>
        </Row>
        <Column verticalArrangement={{ spacedBy: space.xxs }} modifiers={[fillMaxWidth()]}>
          <ComposeText style={open ? nativeStyles.jokerTitleOpen : nativeStyles.jokerTitle} color={colors.text} maxLines={2}>{card.title}</ComposeText>
          <ComposeText style={nativeStyles.jokerStatus} color={card.ready ? colors.accent : colors.hint} maxLines={1}>{card.status}</ComposeText>
        </Column>
        {open && count.max !== undefined && count.max > 0 && (
          <LinearWavyProgressIndicator progress={count.value / count.max} color={colors.accent} trackColor={colors.placeholder}
            amplitude={card.ready ? 1 : 0} modifiers={[fillMaxWidth()]} />
        )}
      </Column>
    </Card>
  );
}

/** iOS: the cards two by two. */
const pairs = <T,>(items: T[]): T[][] => items.flatMap((item, i) => (i % 2 === 0 ? [items.slice(i, i + 2)] : []));

/** Every card, two by two, as native views (Liquid Glass on iOS, Material cards on Android); tapping one opens it. */
export function JokerCardGrid<K extends string>({ cards, onOpen }: { cards: JokerCard<K>[]; onOpen: (key: K) => void }) {
  return (
    <NativeHost>
      {Platform.OS === 'android' ? (
        <FlowRow horizontalArrangement="spaceBetween" verticalArrangement={{ spacedBy: space.md }} modifiers={[fillMaxWidth()]}>
          {cards.map((card) => androidCard(card, onOpen))}
        </FlowRow>
      ) : (
        <Grid horizontalSpacing={space.md} verticalSpacing={space.md}>
          {pairs(cards).map((row) => <Grid.Row key={row[0].key}>{row.map((card) => iosCard(card, onOpen))}</Grid.Row>)}
        </Grid>
      )}
    </NativeHost>
  );
}

/** One card, larger, at the head of its details. */
export function OpenJokerCard({ card }: { card: JokerCard }) {
  return <NativeHost>{Platform.OS === 'android' ? androidCard(card) : iosCard(card)}</NativeHost>;
}
