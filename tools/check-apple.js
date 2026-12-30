// Checks that the App Store Connect key works and the app exists there. Registers the bundle id if it is missing. Prints the Apple team id.
// Needs APP_STORE_CONNECT_PRIVATE_KEY, APP_STORE_CONNECT_KEY_IDENTIFIER and APP_STORE_CONNECT_ISSUER_ID in the environment.
const crypto = require('crypto'), { appId, appName } = require('../capacitor.config.json');
// Values pasted into a settings page often carry stray spaces or line breaks.
for (const n of ['PRIVATE_KEY', 'KEY_IDENTIFIER', 'ISSUER_ID']) process.env['APP_STORE_CONNECT_' + n] = (process.env['APP_STORE_CONNECT_' + n] || '').trim();
const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function token(env, now = Math.floor(Date.now() / 1000)) {
  const body = enc({ alg: 'ES256', kid: env.APP_STORE_CONNECT_KEY_IDENTIFIER, typ: 'JWT' }) + '.' + enc({ iss: env.APP_STORE_CONNECT_ISSUER_ID, iat: now, exp: now + 600, aud: 'appstoreconnect-v1' });
  return body + '.' + crypto.sign('sha256', Buffer.from(body), { key: env.APP_STORE_CONNECT_PRIVATE_KEY, dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
// Says what looks wrong without printing any value. The short fingerprints can be compared with those of the right values.
function why(env) {
  const id = env.APP_STORE_CONNECT_KEY_IDENTIFIER, issuer = env.APP_STORE_CONNECT_ISSUER_ID, sum = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 8);
  if (!/^[A-Z0-9]{10}$/.test(id)) return `The key id should be 10 capital letters and digits, but it has ${id.length} characters or other signs.`;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(issuer)) return `The issuer id should look like 12345678-abcd-..., 36 characters, but it has ${issuer.length}.`;
  return `The values are well formed, so they do not belong together, or the key was revoked. Fingerprints: key ${sum(crypto.createPublicKey(env.APP_STORE_CONNECT_PRIVATE_KEY).export({ type: 'spki', format: 'der' }))}, key id ${sum(id)}, issuer ${sum(issuer)}`;
}
async function ask(what, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com/v1/' + what, { headers: { authorization: 'Bearer ' + token(process.env), 'content-type': 'application/json' }, ...body && { method: 'POST', body: JSON.stringify(body) } });
  if (r.status === 401) throw new Error('Apple refused the key. ' + why(process.env));
  if (!r.ok) throw new Error(`Apple answered ${r.status}: ${(await r.json().catch(() => ({}))).errors?.[0]?.detail || 'no detail'}`);
  return (await r.json()).data;
}
const get = async what => (await ask(what)).map(x => x.attributes);
async function main() {
  // The filters also match longer names, so the exact one is picked here.
  let id = (await get('bundleIds?limit=200&filter[identifier]=' + appId)).find(a => a.identifier === appId);
  if (!id) {
    id = (await ask('bundleIds', { data: { type: 'bundleIds', attributes: { identifier: appId, name: appName, platform: 'IOS' } } })).attributes;
    console.error('Registered the bundle id ' + appId);
  }
  if (process.argv[2] !== 'sign' && !(await get('apps?limit=200&filter[bundleId]=' + appId)).some(a => a.bundleId === appId)) throw new Error(`Add an app with bundle id ${appId} in App Store Connect first.`);
  console.log(process.env.APPLE_TEAM_ID || id.seedId);
}
if (require.main === module) main().catch(e => { console.error('ERROR: ' + e.message); process.exit(1); });
module.exports = { token };
