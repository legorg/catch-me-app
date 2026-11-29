import {
  Box, Column, DropdownMenu, DropdownMenuItem, HorizontalDivider, Icon, IconButton, Shape, Surface, Text as ComposeText,
} from '@expo/ui/jetpack-compose';
import { rotate, width } from '@expo/ui/jetpack-compose/modifiers';
import { Button as SwiftUIButton, Divider, Image as SwiftUIImage, Menu, VStack } from '@expo/ui/swift-ui';
import {
  accessibilityLabel, buttonStyle, disabled as disabledModifier, foregroundStyle, frame, glassEffect, rotationEffect, symbolEffect,
} from '@expo/ui/swift-ui/modifiers';
import { Platform, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import NativeHost from './native-host';
import { useT, type MessageKey } from '../i18n';
import { colors, mapStyles as styles, overMapScheme } from '../styles';
import { useMapTypeMenu } from '../use-map-type-menu';

export type MapType = 'standard' | 'satellite' | 'hybrid';

const MAP_TYPES: { type: MapType; label: MessageKey }[] = [
  { type: 'standard', label: 'map.typeStandard' },
  { type: 'satellite', label: 'map.typeSatellite' },
  { type: 'hybrid', label: 'map.typeHybrid' },
];

const LAYERS_ICON = require('../../assets/icons/layers.xml');
const NORTH_ICON = require('../../assets/icons/navigation.xml');
const LOCATE_ICON = require('../../assets/icons/my_location.xml');

/** iOS: each control's square, and the symbols' size in it, as the system maps' controls. */
const CONTROL_SIZE = 44;
const SYMBOL_SIZE = 20;

/** Android: the dividers' length between two controls. */
const DIVIDER_WIDTH = 28;

type Props = {
  mapType: MapType;
  onMapTypeChange: (mapType: MapType) => void;
  /**
   * On a turned map: where its top points (degrees clockwise from north), and what a tap does next: first turn
   * the grid's row 1 to the top, if the grid is turned and not yet so, otherwise north.
   */
  orientation: { heading: number; next: 'grid' | 'north'; onPress: () => void } | null;
  /** The "my location" control; null without location, e.g. for caught spectators. */
  locate: { locating: boolean; error: string; onPress: () => void } | null;
};

const orientationLabel = (next: 'grid' | 'north') => (next === 'grid' ? 'map.alignGrid' : 'map.north');

/** iOS: the controls in one Liquid Glass capsule, as Apple Maps': the map type as a native menu, divided from the rest. */
function GlassControls({ mapType, onMapTypeChange, orientation, locate }: Props) {
  const t = useT();
  const square = frame({ width: CONTROL_SIZE, height: CONTROL_SIZE });
  return (
    <NativeHost fitWidth colorScheme={overMapScheme}>
      <VStack spacing={0} modifiers={[glassEffect({ glass: { variant: 'regular', interactive: true }, shape: 'capsule' })]}>
        {[
          <Menu key="type" label={<SwiftUIImage systemName="square.3.layers.3d" size={SYMBOL_SIZE} modifiers={[square, foregroundStyle('primary')]} />}
            modifiers={[accessibilityLabel(t('map.type'))]}>
            {MAP_TYPES.map(({ type, label }) => (
              <SwiftUIButton key={type} label={t(label)} systemImage={type === mapType ? 'checkmark' : undefined} onPress={() => onMapTypeChange(type)} />
            ))}
          </Menu>,
          ...(orientation ? [
            <Divider key="orientation-divider" modifiers={[frame({ width: CONTROL_SIZE - 16 })]} />,
            <SwiftUIButton key="orientation" onPress={orientation.onPress} modifiers={[buttonStyle('plain'), accessibilityLabel(t(orientationLabel(orientation.next)))]}>
              <SwiftUIImage systemName="location.north.fill" size={SYMBOL_SIZE} color={colors.game.north}
                modifiers={[square, rotationEffect(-orientation.heading)]} />
            </SwiftUIButton>,
          ] : []),
          ...(locate ? [
            <Divider key="locate-divider" modifiers={[frame({ width: CONTROL_SIZE - 16 })]} />,
            <SwiftUIButton key="locate" onPress={locate.onPress} modifiers={[buttonStyle('plain'), disabledModifier(locate.locating), accessibilityLabel(t('map.myLocation'))]}>
              <SwiftUIImage systemName="location" size={SYMBOL_SIZE}
                modifiers={[square, foregroundStyle('primary'), ...(locate.locating ? [symbolEffect({ effect: 'pulse' })] : [])]} />
            </SwiftUIButton>,
          ] : []),
        ]}
      </VStack>
    </NativeHost>
  );
}

/** Android: the controls in one Material surface, as Google Maps': the map type as a dropdown menu, divided from the rest. */
function MaterialControls({ mapType, onMapTypeChange, orientation, locate }: Props) {
  const t = useT();
  const menu = useMapTypeMenu(onMapTypeChange);
  const divider = <HorizontalDivider color={colors.placeholder} modifiers={[width(DIVIDER_WIDTH)]} />;
  return (
    <NativeHost fitWidth>
      <Surface color={colors.card} contentColor={colors.text} shape={Shape.Pill({})} shadowElevation={3}>
        <Column horizontalAlignment="center">
          <Box>
            <DropdownMenu expanded={menu.open} onDismissRequest={menu.close}>
              <DropdownMenu.Trigger>
                <IconButton onClick={menu.show}><Icon source={LAYERS_ICON} tint={colors.text} contentDescription={t('map.type')} /></IconButton>
              </DropdownMenu.Trigger>
              <DropdownMenu.Items>
                {MAP_TYPES.map(({ type, label }) => (
                  <DropdownMenuItem key={type} onClick={() => menu.choose(type)}
                    elementColors={type === mapType ? { textColor: colors.accent } : undefined}>
                    <DropdownMenuItem.Text><ComposeText>{t(label)}</ComposeText></DropdownMenuItem.Text>
                  </DropdownMenuItem>
                ))}
              </DropdownMenu.Items>
            </DropdownMenu>
          </Box>
          {orientation && divider}
          {orientation && (
            <IconButton onClick={orientation.onPress}>
              <Icon source={NORTH_ICON} tint={colors.game.north} contentDescription={t(orientationLabel(orientation.next))}
                modifiers={[rotate(-orientation.heading)]} />
            </IconButton>
          )}
          {locate && divider}
          {locate && (
            <IconButton onClick={locate.onPress} enabled={!locate.locating}>
              <Icon source={LOCATE_ICON} tint={colors.accent} contentDescription={t('map.myLocation')} />
            </IconButton>
          )}
        </Column>
      </Surface>
    </NativeHost>
  );
}

/**
 * The map's controls, combined in one native group at its bottom end: the map type, one button that turns a
 * turned map straight (grid, then north), and "my location", whose error shows above.
 */
export default function MapControls({ style, ...props }: Props & { style?: StyleProp<ViewStyle> }) {
  const error = props.locate?.error;
  return (
    <View style={[styles.controls, style]}>
      {!!error && <Text style={styles.locateError}>{error}</Text>}
      {Platform.OS === 'ios' ? <GlassControls {...props} /> : <MaterialControls {...props} />}
    </View>
  );
}
