import { Header, ListGroup, ListRow } from '@log/design';
import { useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { pages } from '../../gallery/pages';

export default function Gallery() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Header title="Component gallery" big topInset={insets.top} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <ListGroup>
          {pages.map((p) => (
            <ListRow key={p.key} title={p.title} detail={p.detail} onPress={() => router.push({ pathname: '/gallery/[page]', params: { page: p.key } })} />
          ))}
        </ListGroup>
      </ScrollView>
    </>
  );
}
