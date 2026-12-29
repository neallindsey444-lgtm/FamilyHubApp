import { Alert, Linking, Text } from 'react-native';
import { linkSite, splitLinks } from '../lib/links';
import { usePalette } from '../theme/theme';
import { Button, Txt } from './ui';

export function openLink(url: string) {
  Linking.openURL(url).catch(() => Alert.alert('That link wouldn’t open', 'Check it was copied in full.'));
}

/** Text whose web links can be tapped. */
export function LinkText({ text }: { text: string }) {
  const p = usePalette();
  return (
    <Txt variant="small" color={p.ink}>
      {splitLinks(text).map((x, i) =>
        x.url ? (
          <Text key={i} accessibilityRole="link" onPress={() => openLink(x.url!)} style={{ color: p.accentText, textDecorationLine: 'underline' }}>
            {x.text}
          </Text>
        ) : (
          x.text
        ),
      )}
    </Txt>
  );
}

/** A button for each link in a note. */
export function LinkButtons({ text }: { text: string }) {
  const urls = [...new Set(splitLinks(text).flatMap((x) => x.url ?? []))];
  return urls.map((u) => <Button key={u} label={`Open ${linkSite(u)}`} icon="open-outline" kind="outline" onPress={() => openLink(u)} />);
}
