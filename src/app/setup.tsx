import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Card, Field, Screen, Segmented, Txt, styles } from '../components/ui';
import { createFamily, joinFamily, signOut, useSession } from '../data/session';
import { MEMBER_COLORS, usePalette } from '../theme/theme';

export default function Setup() {
  const p = usePalette();
  const loadError = useSession((s) => s.error);
  const [how, setHow] = useState<'join' | 'create'>('join');
  const [myName, setMyName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [code, setCode] = useState('');
  const [color, setColor] = useState(MEMBER_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    if (!myName.trim()) return setError('Add your name.');
    setBusy(true);
    setError(null);
    const err =
      how === 'create'
        ? await createFamily(familyName || 'Our family', myName, color.color, color.tint)
        : await joinFamily(code, myName, color.color, color.tint);
    setBusy(false);
    if (err) setError(how === 'join' ? 'That invite code isn’t valid or has expired. Ask a parent for a new one.' : err);
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <Txt variant="title" accessibilityRole="header" style={{ marginTop: 20 }}>Welcome</Txt>
      <Txt variant="small">Join your family with an invite code from a parent, or set up a new family if you’re the first.</Txt>
      {loadError ? <Txt variant="smallStrong" color={p.danger}>Couldn’t reach the server: {loadError}</Txt> : null}

      <Segmented
        options={[{ value: 'join', label: 'Join a family' }, { value: 'create', label: 'Start a family' }]}
        value={how}
        onChange={setHow}
      />

      <Card style={{ gap: 14 }}>
        <Field label="Your name" value={myName} onChangeText={setMyName} placeholder="e.g. Ella" />
        {how === 'join' ? (
          <Field label="Invite code" value={code} onChangeText={setCode} placeholder="e.g. K7PQ2XMA" autoCapitalize="characters" />
        ) : (
          <Field label="Family name" value={familyName} onChangeText={setFamilyName} placeholder="e.g. The Smiths" />
        )}
        <Txt variant="smallStrong" color={p.sub}>Your colour</Txt>
        <View style={styles.wrap}>
          {MEMBER_COLORS.map((c) => {
            const sel = c.color === color.color;
            return (
              <Pressable
                key={c.color}
                onPress={() => setColor(c)}
                accessibilityRole="button"
                accessibilityState={{ selected: sel }}
                accessibilityLabel={`Colour ${c.color}`}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.tint, borderWidth: sel ? 3 : 0, borderColor: c.color, alignItems: 'center', justifyContent: 'center' }}
              >
                <Txt variant="smallStrong" color={c.color}>{myName.trim().slice(0, 1).toUpperCase() || 'A'}</Txt>
              </Pressable>
            );
          })}
        </View>
        {how === 'create' ? <Txt variant="small">You’ll be a parent, so you can invite everyone else.</Txt> : null}
        <Button
          label={busy ? 'One moment…' : how === 'join' ? 'Join family' : 'Create family'}
          onPress={go}
          disabled={busy || (how === 'join' && code.trim().length < 6)}
        />
        {error ? <Txt variant="smallStrong" color={p.danger}>{error}</Txt> : null}
      </Card>
      <Button label="Sign out" kind="quiet" onPress={signOut} />
    </Screen>
  );
}
