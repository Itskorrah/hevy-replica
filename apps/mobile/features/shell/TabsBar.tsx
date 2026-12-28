import { TabBar, useTheme, type IconName } from '@log/design';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t, type TextKey } from '../../lib/i18n';
import { WorkoutBar } from './WorkoutBar';

const TABS: { name: string; label: TextKey; icon: IconName }[] = [
  { name: 'index', label: 'tabs.home', icon: 'home' },
  { name: 'train', label: 'tabs.train', icon: 'train' },
  { name: 'you', label: 'tabs.you', icon: 'you' },
];

export function TabsBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { c } = useTheme();
  const active = state.routes[state.index]?.name ?? 'index';
  return (
    <View style={{ backgroundColor: c.surface }}>
      <WorkoutBar />
      <TabBar
        tabs={TABS.map((tab) => ({ key: tab.name, label: t(tab.label), icon: tab.icon }))}
        active={active}
        bottomInset={insets.bottom}
        onSelect={(name) => {
          const route = state.routes.find((r) => r.name === name);
          if (!route) return;
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (name !== active && !event.defaultPrevented) navigateToTab(route.key);
        }}
      />
    </View>
  );
}
