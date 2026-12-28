import { Redirect } from 'expo-router';

/** Until milestone M0 the app is only the component gallery. */
export default function Index() {
  return <Redirect href="/gallery" />;
}
