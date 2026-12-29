import { Header, SortList, T, useTheme, type SortItem } from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const NAMES = ['Barbell bench press', 'Dumbbell curl', 'Triceps pushdown', 'Seated cable row with a long name that does not fit', 'Squat', 'Leg curl', 'Calf raise', 'Plank', 'Lat pulldown', 'Face pull', 'Hip thrust', 'Lunge', 'Deadlift', 'Pull-up', 'Dip'];

/** The list a workout and a routine folder are put in order with. */
export function Sorting({ onBack }: { onBack: () => void }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<SortItem[]>(() => NAMES.map((title, i) => ({ id: String(i), title, detail: '3 sets', superset: i === 1 || i === 2 ? { letter: 'A', position: i, color: 1 } : undefined })));
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Header title="Sorting" onBack={onBack} topInset={insets.top} />
      <SortList
        items={items} bottomInset={insets.bottom} header={<T kind="small" color="textMuted" style={{ padding: 16 }}>Drag a line by its handle.</T>}
        onMove={(id, to) => setItems((all) => { const rest = all.filter((x) => x.id !== id); rest.splice(to, 0, all.find((x) => x.id === id)!); return rest; })}
      />
    </View>
  );
}
