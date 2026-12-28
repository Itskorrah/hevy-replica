import { Tabs } from 'expo-router/js-tabs';
import { TabsBar } from '../../features/shell/TabsBar';

export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabsBar {...props} />}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="train" />
      <Tabs.Screen name="you" />
    </Tabs>
  );
}
