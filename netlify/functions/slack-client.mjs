// Slack slash command /client and its new-client form (interactivity) -> Firestore slackRequests/{id}. Org policy blocks public Cloud
// Functions on build-signals-client-portal, so this relay takes Slack's request and stores it as is.
// It holds no secrets: the Firestore trigger onSlackRequest checks Slack's signature before acting
// and answers on Slack's response_url. (Leo, Dec 16 2026)
const API_KEY = 'AIzaSyADdLA3tFXkTo-WrIbbrox9vvO0inYIotI'; // Firebase web key: public by design (see netlify.toml)
const URL_ = 'https://firestore.googleapis.com/v1/projects/build-signals-client-portal/databases/(default)/documents/slackRequests?key=' + API_KEY;

export default async (req) => {
  if (req.method !== 'POST') return new Response('POST only', { status: 405 });
  const raw = await req.text();
  if (raw.length > 30000) return new Response('too large', { status: 413 });
  const ts = req.headers.get('x-slack-request-timestamp') || '';
  const sig = req.headers.get('x-slack-signature') || '';
  if (!ts || !sig) return new Response('missing signature', { status: 401 });
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { raw: { stringValue: raw }, ts: { stringValue: ts }, sig: { stringValue: sig }, createdAt: { integerValue: String(Date.now()) } } })
  });
  if (!r.ok) return new Response(JSON.stringify({ response_type: 'ephemeral', text: 'Couldn\'t reach the portal. Try again in a minute.' }), { headers: { 'Content-Type': 'application/json' } });
  return new Response('', { status: 200 });
};

export const config = { path: '/slack/client' };
