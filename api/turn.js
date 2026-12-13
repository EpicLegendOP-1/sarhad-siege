/* Sarhad Siege · TURN logins for Duels (Vercel serverless function, served at /api/turn).
   Duels connect the two players directly. On many phone networks a true direct link is blocked, so the
   match falls back to a slow relay. A TURN server fixes that: it carries the direct link through a nearby
   Cloudflare server instead. This function asks Cloudflare for a short-lived TURN login and gives it only to
   players who are signed in to the game, so the secret Cloudflare key never reaches the browser.

   Setup (once): in Vercel > the project > Settings > Environment Variables add
     CF_TURN_KEY_ID     = the "Turn Token ID" from Cloudflare dashboard > Realtime > TURN Server
     CF_TURN_API_TOKEN  = the "API Token" shown next to it
   then redeploy. Without them this answers 503 and Duels keep working the old way (no TURN). */
'use strict';
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://jrmuxfofqqclridphbmd.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_KEY || 'sb_publishable_gKUlWOm7kcuzqgJfY0pukg_Lavz5c9X';
const TTL = 4 * 3600; // seconds a login stays valid (longer than any duel)

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*'); // the Android app runs from its own origin
  res.setHeader('Access-Control-Allow-Headers', 'Authorization');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method !== 'GET') { res.statusCode = 405; return res.end(); }
  const keyId = process.env.CF_TURN_KEY_ID, token = process.env.CF_TURN_API_TOKEN;
  if (!keyId || !token) { res.statusCode = 503; return res.end('TURN not set up'); }

  /* only signed-in players: check their Supabase login */
  const auth = String(req.headers.authorization || '');
  if (!/^Bearer [\w.-]{20,4000}$/.test(auth)) { res.statusCode = 401; return res.end(); }
  let uid = '';
  try {
    const u = await fetch(SUPABASE_URL + '/auth/v1/user', { headers: { apikey: SUPABASE_KEY, Authorization: auth } });
    if (!u.ok) { res.statusCode = 401; return res.end(); }
    uid = String((await u.json()).id || '');
  } catch (e) { res.statusCode = 502; return res.end(); }

  try {
    const r = await fetch('https://rtc.live.cloudflare.com/v1/turn/keys/' + encodeURIComponent(keyId) + '/credentials/generate-ice-servers', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      // customIdentifier lets the Cloudflare dashboard show usage per player
      body: JSON.stringify({ ttl: TTL, customIdentifier: uid.replace(/-/g, '').slice(0, 32) })
    });
    if (!r.ok) { res.statusCode = 502; return res.end(); }
    const j = await r.json();
    /* drop port 53 addresses: many browsers block them and they only slow the connection down */
    const iceServers = (j.iceServers || []).map(s => {
      const urls = (Array.isArray(s.urls) ? s.urls : [s.urls]).filter(x => typeof x === 'string' && !/:53(\?|$)/.test(x));
      return Object.assign({}, s, { urls });
    }).filter(s => s.urls.length);
    res.setHeader('Content-Type', 'application/json');
    res.statusCode = 200;
    return res.end(JSON.stringify({ iceServers, ttl: TTL }));
  } catch (e) { res.statusCode = 502; return res.end(); }
};
