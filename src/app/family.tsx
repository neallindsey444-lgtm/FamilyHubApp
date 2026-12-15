import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import {
  Avatar, Button, Card, Field, Ionicons, Rows, Screen, Section, Segmented, TopBar, Txt, styles,
} from '../components/ui';
import { useMe, useMembers } from '../data/hooks';
import { createInvite, signOut } from '../data/session';
import { useStore } from '../data/store';
import { nowIso } from '../lib/id';
import { ACCENTS, MEMBER_COLORS, usePalette, type TextSize, type ThemeMode } from '../theme/theme';

export default function Family() {
  const p = usePalette();
  const members = useMembers();
  const me = useMe();
  const mode = useStore((s) => s.mode);
  const familyName = useStore((s) => s.familyName);
  const settings = useStore((s) => s.settings);
  const { updateSettings, put } = useStore.getState();
  const isParent = me?.role === 'parent';

  const [name, setName] = useState(me?.name ?? '');
  const [invite, setInvite] = useState<{ code?: string; error?: string } | null>(null);
  const [inviteRole, setInviteRole] = useState<'member' | 'parent'>('member');

  const saveMe = (patch: Partial<NonNullable<typeof me>>) => {
    if (!me) return;
    put('members', { ...me, ...patch, updatedAt: nowIso() });
  };

  const makeInvite = async () => {
    setInvite(null);
    setInvite(await createInvite(inviteRole));
  };

  const shareInvite = (code: string) =>
    Share.share({ message: `Join our family on Family Hub: open the app, sign in, choose “Join a family” and enter code ${code} (valid for 7 days).` });

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar backLabel="More" />
      <Txt variant="heading" accessibilityRole="header">{"Family & theme"}</Txt>

      <Section title={familyName}>
        <Rows>
          {members.map((m) => (
            <View key={m.id} style={styles.row}>
              <Avatar member={m} />
              <Txt variant="bodyStrong" style={{ flex: 1 }}>{m.name}{m.id === me?.id ? ' (you)' : ''}</Txt>
              <Txt variant="small">{m.role === 'parent' ? 'Parent' : 'Member'}</Txt>
            </View>
          ))}
        </Rows>
      </Section>

      {isParent ? (
        <Section title="Invite someone">
          <Card style={{ gap: 12 }}>
            <Txt variant="small">
              Only people with an invite code can join. Each code works once and expires after 7 days.
            </Txt>
            <Segmented
              options={[{ value: 'member', label: 'Child / member' }, { value: 'parent', label: 'Parent' }]}
              value={inviteRole}
              onChange={setInviteRole}
            />
            <Button label="Create invite code" icon="key-outline" onPress={makeInvite} disabled={mode === 'demo'} />
            {mode === 'demo' ? <Txt variant="small">Invites work once the app is connected to Supabase.</Txt> : null}
            {invite?.error ? <Txt variant="smallStrong" color={p.danger}>{invite.error}</Txt> : null}
            {invite?.code ? (
              <View style={{ alignItems: 'center', gap: 10 }}>
                <Txt variant="title" style={{ letterSpacing: 6 }} selectable>{invite.code}</Txt>
                <Button label="Share code" kind="outline" icon="share-outline" onPress={() => shareInvite(invite.code!)} />
              </View>
            ) : null}
          </Card>
        </Section>
      ) : null}

      {me ? (
        <Section title="Me">
          <Card style={{ gap: 12 }}>
            <Field label="My name" value={name} onChangeText={setName} />
            {name.trim() && name.trim() !== me.name ? (
              <Button
                label="Save name"
                kind="outline"
                onPress={() => saveMe({ name: name.trim(), initial: name.trim().slice(0, 1).toUpperCase() })}
              />
            ) : null}
            <Txt variant="smallStrong" color={p.sub}>My colour on events and tags</Txt>
            <View style={styles.wrap}>
              {MEMBER_COLORS.map((c) => {
                const sel = c.color === me.color;
                return (
                  <Pressable
                    key={c.color}
                    onPress={() => saveMe(c)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    accessibilityLabel={`Colour ${c.color}`}
                    style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.tint, borderWidth: sel ? 3 : 0, borderColor: c.color, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <Txt variant="smallStrong" color={c.color}>{me.initial}</Txt>
                  </Pressable>
                );
              })}
            </View>
          </Card>
        </Section>
      ) : null}

      <Section title="My theme">
        <Card style={{ gap: 14 }}>
          <Txt variant="smallStrong" color={p.sub}>Accent colour</Txt>
          <View style={styles.wrap}>
            {ACCENTS.map((a) => {
              const sel = a.hex.toLowerCase() === settings.accent.toLowerCase();
              return (
                <Pressable
                  key={a.hex}
                  onPress={() => updateSettings({ accent: a.hex })}
                  accessibilityRole="button"
                  accessibilityLabel={a.name}
                  accessibilityState={{ selected: sel }}
                  style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: a.hex, borderWidth: 3, borderColor: sel ? p.surface : 'transparent', alignItems: 'center', justifyContent: 'center' }}
                >
                  {sel ? <Ionicons name="checkmark" size={20} color="#FFFFFF" /> : null}
                </Pressable>
              );
            })}
          </View>
          <Txt variant="smallStrong" color={p.sub}>Appearance</Txt>
          <Segmented<ThemeMode>
            options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'auto', label: 'Auto' }]}
            value={settings.mode}
            onChange={(v) => updateSettings({ mode: v })}
          />
          <Txt variant="smallStrong" color={p.sub}>Text size</Txt>
          <Segmented<TextSize>
            options={[{ value: 'small', label: 'Small' }, { value: 'default', label: 'Default' }, { value: 'large', label: 'Large' }]}
            value={settings.textSize}
            onChange={(v) => updateSettings({ textSize: v })}
          />
          <Txt variant="small">Your theme is just for you; the family sees the same events and lists.</Txt>
        </Card>
      </Section>

      {mode === 'live' ? <Button label="Sign out" kind="danger" icon="log-out-outline" onPress={signOut} /> : null}
    </Screen>
  );
}
