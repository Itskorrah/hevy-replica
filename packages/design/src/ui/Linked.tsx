import { useMemo, type ComponentProps } from 'react';
import { Linking, Text } from 'react-native';
import { linkParts } from '../logic/links';
import { T } from './T';

/** Text someone typed. Addresses in it are underlined and open in the browser. */
export function Linked({ children, ...rest }: Omit<ComponentProps<typeof T>, 'children'> & { children: string }) {
  const parts = useMemo(() => linkParts(children), [children]);
  return (
    <T {...rest}>
      {parts.map(({ text, url }, i) => (url ? <Text key={i} accessibilityRole="link" onPress={() => void Linking.openURL(url).catch(() => {})} style={{ textDecorationLine: 'underline' }}>{text}</Text> : text))}
    </T>
  );
}
