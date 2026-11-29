import { Switch as UniversalSwitch } from '@expo/ui';

import NativeHost from './native-host';

type Props = {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
};

/**
 * A settings row: the label, and a native switch at its end (Material 3 on Android, where the whole row toggles, a
 * SwiftUI toggle on iOS), as Expo UI's universal switch, hosted with the app's theme.
 */
export default function Switch({ label, value, onChange, disabled = false }: Props) {
  return (
    <NativeHost>
      <UniversalSwitch label={label} value={value} onValueChange={onChange} disabled={disabled} />
    </NativeHost>
  );
}
