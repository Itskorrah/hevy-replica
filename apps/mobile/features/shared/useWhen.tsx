import { Button, Sheet, size, useTheme } from '@log/design';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { t } from '../../lib/i18n';

interface Options { title: string; value: number; timeZone: string; /** Never later than now: nobody has trained tomorrow. */ onChange: (at: number) => void }

/** Date and time in the system's own picker: one wheel in a sheet on iOS, two dialogs after each other on Android. */
export function useWhen({ title, value, timeZone, onChange }: Options): { open: () => void; sheet: ReactNode } {
  const { scheme } = useTheme();
  const [draft, setDraft] = useState<number | null>(null);
  const change = (at: number) => onChange(Math.min(at, Date.now()));
  const open = () => {
    if (Platform.OS !== 'android') return setDraft(value);
    const shared = { timeZoneName: timeZone, maximumDate: new Date() };
    DateTimePickerAndroid.open({
      ...shared, value: new Date(value), mode: 'date',
      onValueChange: (_e, day) => DateTimePickerAndroid.open({ ...shared, value: day, mode: 'time', onValueChange: (_x, at) => change(at.getTime()) }),
    });
  };
  const sheet = draft !== null && (
    <Sheet open title={title} onClose={() => setDraft(null)} footer={<Button label={t('common.done')} full onPress={() => { change(draft); setDraft(null); }} />}>
      <View style={{ alignItems: 'center', paddingHorizontal: size.gutter }}>
        <DateTimePicker value={new Date(draft)} mode="datetime" display="spinner" themeVariant={scheme} timeZoneName={timeZone} maximumDate={new Date()} onValueChange={(_e, at) => setDraft(at.getTime())} />
      </View>
    </Sheet>
  );
  return { open, sheet };
}
