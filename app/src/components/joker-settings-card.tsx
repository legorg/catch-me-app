import { Text, View } from 'react-native';

import type { JokerSettings as Settings } from '@/api/types';
import FormSection from '@/components/form-section';
import Segmented from '@/components/segmented';
import { useT } from '@/i18n';
import { HUNTER_JOKER_KINDS, JOKER_ALLOWANCES, JOKER_TITLE_KEYS, RUNNER_JOKER_KINDS, type JokerKind } from '@/joker-settings';
import { styles } from '@/styles';

type Props = {
  settings: Settings;
  onChange: (kind: JokerKind, allowance: number) => void;
  onZoneAlertChange: (enabled: boolean) => void;
  disabled: boolean;
};

/** Form sections for how often each joker may be used in the new game, and whether the zone alert is on. */
export default function JokerSettings({ settings, onChange, onZoneAlertChange, disabled }: Props) {
  const t = useT();
  return (
    <>
      <FormSection title={t('create.hunterJokers')} footer={t('create.hunterJokersHint')}>
        {HUNTER_JOKER_KINDS.map((kind) => <AllowanceRow key={kind} kind={kind} settings={settings} onChange={onChange} disabled={disabled} />)}
      </FormSection>
      <FormSection title={t('create.runnerJokers')} footer={t('create.runnerJokersHint')}>
        {RUNNER_JOKER_KINDS.map((kind) => <AllowanceRow key={kind} kind={kind} settings={settings} onChange={onChange} disabled={disabled} />)}
      </FormSection>
      <FormSection title={t('joker.zoneAlert.title')} footer={t('create.zoneAlertHint')}>
        {/* A picker value cannot be a boolean, so on and off are the words. */}
        <Segmented
          options={[{ value: 'on', label: t('create.zoneAlertOn') }, { value: 'off', label: t('create.zoneAlertOff') }]}
          selected={settings.zoneAlert.enabled ? 'on' : 'off'}
          onChange={(value) => onZoneAlertChange(value === 'on')}
          accessibilityLabel={t('joker.zoneAlert.title')} disabled={disabled} />
      </FormSection>
    </>
  );
}

/** One row per joker: its name above how many uses it gets. */
function AllowanceRow({ kind, settings, onChange, disabled }: Omit<Props, 'onZoneAlertChange'> & { kind: JokerKind }) {
  const t = useT();
  const joker = t(JOKER_TITLE_KEYS[kind]);
  return (
    <View style={styles.gapSmall}>
      <Text style={styles.text}>{joker}</Text>
      <Segmented
        options={JOKER_ALLOWANCES.map((allowance) => ({ value: allowance, label: String(allowance) }))}
        selected={settings[kind].allowance}
        onChange={(allowance) => onChange(kind, allowance)}
        accessibilityLabel={joker} disabled={disabled} />
    </View>
  );
}
