import { useState } from 'react';
import { Image, View } from 'react-native';
import { Button, Card, Field, Screen, Txt } from '../components/ui';
import { sendCode, verifyCode } from '../data/session';
import { usePalette } from '../theme/theme';

export default function SignIn() {
  const p = usePalette();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const askForCode = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter your email address.');
    setBusy(true);
    setError(null);
    const err = await sendCode(email);
    setBusy(false);
    if (err) setError(err);
    else setStep('code');
  };

  const check = async () => {
    setBusy(true);
    setError(null);
    const err = await verifyCode(email, code);
    setBusy(false);
    if (err) setError('That code didn’t work. Check it, or ask for a new one.');
    // On success the app moves on by itself.
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={{ alignItems: 'center', gap: 12, marginTop: 40 }}>
        <Image source={require('../../assets/icon.png')} style={{ width: 72, height: 72, borderRadius: 22 }} accessibilityIgnoresInvertColors />
        <Txt variant="title" accessibilityRole="header">Kinly</Txt>
        <Txt variant="body" color={p.accentText} style={{ fontWeight: '600' }}>Your family, perfectly in sync</Txt>
        <Txt variant="small" style={{ textAlign: 'center' }}>Calendar, lists, meals and jobs, shared on everyone’s phone.</Txt>
      </View>

      <Card style={{ gap: 14 }}>
        {step === 'email' ? (
          <>
            <Field
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <Button label={busy ? 'Sending…' : 'Email me a sign-in code'} onPress={askForCode} disabled={busy} />
            <Txt variant="small">No password needed. We’ll email you a 6-digit code.</Txt>
          </>
        ) : (
          <>
            <Txt>We sent a code to <Txt variant="bodyStrong">{email.trim()}</Txt>.</Txt>
            <Field label="Code" value={code} onChangeText={setCode} placeholder="123456" keyboardType="number-pad" autoComplete="one-time-code" />
            <Button label={busy ? 'Checking…' : 'Sign in'} onPress={check} disabled={busy || code.trim().length < 6} />
            <Button label="Use a different email" kind="quiet" onPress={() => { setStep('email'); setCode(''); }} />
          </>
        )}
        {error ? <Txt variant="smallStrong" color={p.danger}>{error}</Txt> : null}
      </Card>
    </Screen>
  );
}
