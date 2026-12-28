import { EmptyState, Header } from '@log/design';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pages } from '../../gallery/pages';

export default function GalleryPage() {
  const { page, y } = useLocalSearchParams<{ page: string; y?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const found = pages.find((p) => p.key === page);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/gallery'));
  if (!found) return <EmptyState icon="search" title="No such page" action={{ label: 'Open the gallery', onPress: back }} />;
  if (found.fullScreen) return <found.Component onBack={back} />;
  return (
    <>
      <Header title={found.title} onBack={back} topInset={insets.top} />
      <ScrollView key={y} contentOffset={{ x: 0, y: Number(y ?? 0) }} contentContainerStyle={{ gap: 24, paddingVertical: 12, paddingBottom: insets.bottom + 32 }}>
        <found.Component onBack={back} />
      </ScrollView>
    </>
  );
}
