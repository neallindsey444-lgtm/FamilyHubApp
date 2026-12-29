// Sends push notifications to family members' phones through Expo's push
// service. Called by the app when someone is tagged on a list, asks for a
// pick-up, finishes a job, and so on.
//
// Only people in the caller's own family can be notified, and each phone's
// "Notify me about" choices (its device record's `muted` list) are respected.
import { createClient } from 'npm:@supabase/supabase-js@2';

const FEATURES = ['calendar', 'lists', 'meals', 'jobs', 'checkins'];
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

interface Body {
  memberIds: string[];
  title: string;
  body: string;
  feature: string;
}

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'POST only' });
  const auth = req.headers.get('Authorization');
  if (!auth) return json(401, { error: 'Not signed in' });

  let input: Body;
  try {
    input = await req.json();
  } catch {
    return json(400, { error: 'Bad request' });
  }
  if (!Array.isArray(input.memberIds) || !FEATURES.includes(input.feature)) return json(400, { error: 'Bad request' });
  const title = String(input.title ?? '').slice(0, 100);
  const text = String(input.body ?? '').slice(0, 300);

  const url = Deno.env.get('SUPABASE_URL')!;
  // Act as the caller, so row-level security limits what we can see.
  const asCaller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: auth } },
  });
  const { data: userData } = await asCaller.auth.getUser(auth.replace(/^Bearer\s+/i, ''));
  const user = userData.user;
  if (!user) return json(401, { error: 'Not signed in' });

  const { data: membership } = await asCaller
    .from('family_members')
    .select('family_id, member_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (!membership) return json(403, { error: 'Not in a family' });

  const targets = input.memberIds.filter((id) => id !== membership.member_id);
  if (!targets.length) return json(200, { sent: 0 });

  const { data: devices, error } = await asCaller
    .from('records')
    .select('data')
    .eq('family_id', membership.family_id)
    .eq('kind', 'devices')
    .eq('deleted', false);
  if (error) return json(500, { error: error.message });

  const tokens = (devices ?? [])
    .map((r) => r.data as { memberId: string; pushToken: string | null; muted?: string[] })
    .filter((d) => targets.includes(d.memberId) && d.pushToken && !(d.muted ?? []).includes(input.feature))
    .map((d) => d.pushToken as string);

  let sent = 0;
  for (let i = 0; i < tokens.length; i += 100) {
    const messages = tokens.slice(i, i + 100).map((to) => ({ to, title, body: text, sound: 'default', data: { feature: input.feature } }));
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(messages),
    });
    if (res.ok) sent += messages.length;
  }
  return json(200, { sent });
});
