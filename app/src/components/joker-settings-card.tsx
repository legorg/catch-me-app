import type { JokerSettings as Settings } from '@/api/types';
import FormSection from '@/components/form-section';
import Stepper from '@/components/stepper';
import Switch from '@/components/switch';
import { useT } from '@/i18n';
import { HUNTER_JOKER_KINDS, JOKER_ALLOWANCES, JOKER_TITLE_KEYS, RUNNER_JOKER_KINDS, type JokerKind } from '@/joker-settings';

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
        <Switch label={t('joker.zoneAlert.title')} value={settings.zoneAlert.enabled} onChange={onZoneAlertChange} disabled={disabled} />
      </FormSection>
    </>
  );
}

/** One row per joker: its name, how many uses it gets, and a stepper; 0 turns it off. */
function AllowanceRow({ kind, settings, onChange, disabled }: Omit<Props, 'onZoneAlertChange'> & { kind: JokerKind }) {
  const t = useT();
  return (
    <Stepper label={t(JOKER_TITLE_KEYS[kind])} value={settings[kind].allowance} min={JOKER_ALLOWANCES[0]} max={JOKER_ALLOWANCES[JOKER_ALLOWANCES.length - 1]}
      onChange={(allowance) => onChange(kind, allowance)} disabled={disabled} />
  );
}
