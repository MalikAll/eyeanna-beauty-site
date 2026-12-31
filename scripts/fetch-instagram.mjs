import { writeFile } from 'node:fs/promises';
const token = process.env.INSTAGRAM_ACCESS_TOKEN;
if (!token) { console.error('Missing INSTAGRAM_ACCESS_TOKEN secret'); process.exit(1); }
const V = 'v26.0';
async function get(path) {
  const r = await fetch(`https://graph.facebook.com/${V}/${path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`);
  const j = await r.json();
  if (!r.ok || j.error) throw new Error(JSON.stringify(j.error || j));
  return j;
}
let igId = process.env.INSTAGRAM_USER_ID;
if (!igId) {
  const assigned = await get('me/assigned_instagram_accounts?fields=id,username');
  const acct = (assigned.data || []).find(a => a.username === 'eyeannabeauty') || assigned.data?.[0];
  if (!acct) throw new Error('No Instagram account assigned to this token');
  igId = acct.id;
}
const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username';
const media = await get(`${igId}/media?fields=${fields}&limit=12`);
const posts = (media.data || []).map(p => ({
  id: p.id,
  caption: (p.caption || '').slice(0, 220),
  media_type: p.media_type,
  image: p.media_type === 'VIDEO' ? (p.thumbnail_url || p.media_url) : p.media_url,
  permalink: p.permalink,
  timestamp: p.timestamp,
})).filter(p => p.image && p.permalink);
await writeFile(new URL('../instagram.json', import.meta.url),
  JSON.stringify({ updated: new Date().toISOString(), posts }, null, 2));
console.log(`Wrote ${posts.length} posts`);
