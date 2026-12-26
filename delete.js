// Deletes an account without the game: signs in with Google, shows whose village it is, and asks once more.
const URL_ = 'https://qhyhapfhlnwfjchrjsxh.supabase.co', KEY = 'sb_publishable_5exhvNHsDwntWi_ZyGg26g_QFvhDPpz';
const $ = (id) => document.getElementById(id), HOME = new URL('delete.html', location.href).href;
const plain = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let token = null;

async function ask(path, body, method = 'POST') {
  const r = await fetch(URL_ + path, {
    method,
    headers: { apikey: KEY, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body && JSON.stringify(body),
  });
  const x = await r.json().catch(() => null);
  if (!r.ok) throw new Error(x?.msg ?? x?.message ?? r.status);
  return x;
}
/** One sentence and the buttons below it. */
function show(said, ...buttons) {
  $('said').textContent = said;
  $('said').hidden = !said;
  $('buttons').replaceChildren(...buttons.map(([text, go, calm]) => {
    const b = document.createElement('button');
    b.className = calm ? 'button calm' : 'button';
    b.textContent = text;
    b.onclick = go;
    return b;
  }));
}
async function signIn() {
  const secret = plain(crypto.getRandomValues(new Uint8Array(48))),
    hash = plain(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))));
  sessionStorage.setItem('secret', secret);
  const q = new URLSearchParams({ provider: 'google', redirect_to: HOME, code_challenge: hash, code_challenge_method: 's256', prompt: 'select_account' });
  location.href = `${URL_}/auth/v1/authorize?${q}`;
}
const again = ['Sign in with Google', signIn];
const fail = (e) => {
  console.warn(e);
  show('That did not work. Nothing was deleted. Please try again, or write to us.', again);
};
async function remove() {
  show('Deleting');
  try {
    await ask('/rest/v1/rpc/delete_me', {});
  } catch (e) {
    // The answer may have been lost on its way: whether it is done shows only a new look.
    console.warn(e);
    return show('The server did not confirm it. Please sign in once more to see whether your account is still there.', again);
  }
  token = null;
  $('text').hidden = true;
  show('Your account and everything that belongs to it are deleted.');
}
async function came(code) {
  show('One moment');
  token = (await ask('/auth/v1/token?grant_type=pkce', { auth_code: code, code_verifier: sessionStorage.getItem('secret') })).access_token;
  sessionStorage.removeItem('secret');
  const [who] = await ask('/rest/v1/players?select=name,tag', null, 'GET'), [village] = await ask('/rest/v1/villages?select=hq,medals', null, 'GET');
  if (!who) {
    // Signing in here made an empty account. It goes away again, so that nothing stays behind.
    await ask('/rest/v1/rpc/delete_me', {});
    token = null;
    return show('No village belongs to this Google account, so there is nothing to delete.', ['Try another account', signIn]);
  }
  $('text').textContent = `You are ${who.name} #${who.tag}${village ? `, Headquarters ${village.hq}, ${village.medals} medals` : ''}.`;
  show('Do you want to delete all of this for good?', ['Yes, delete it all', remove], ['No, keep it', () => {
    ask('/auth/v1/logout?scope=local', {}).catch(() => {});
    token = null;
    $('text').textContent = 'Nothing was deleted.';
    show('', again);
  }, true]);
}
$('in').onclick = () => signIn().catch(fail);
const q = new URLSearchParams(location.search);
if (q.has('code') || q.has('error')) {
  history.replaceState(null, '', HOME);
  if (q.has('code')) came(q.get('code')).catch(fail);
  else show('You were not signed in. Nothing was deleted.', again);
}
