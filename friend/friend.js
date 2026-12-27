// The page behind an invite link: it hands the code to the game. The code stands behind the #, so it is never sent to a server by opening this page.
const $ = (id) => document.getElementById(id), [, code, back] = location.hash.match(/^#([a-z0-9]{16})(-no)?$/) ?? [];
if (!code) {
  $('with').hidden = true;
  $('none').hidden = false;
} else {
  const here = location.href.split('#')[0] + '#' + code;
  // Android opens the game with this address, or comes back to this page when there is none.
  $('open').href = /android/i.test(navigator.userAgent)
    ? `intent://friend/${code}#Intent;scheme=com.lamastudios.battleflame;package=com.lamastudios.battleflame;S.browser_fallback_url=${encodeURIComponent(here + '-no')};end`
    : `com.lamastudios.battleflame://friend/${code}`;
  const say = (text) => {
    $('said').textContent = text;
    $('said').hidden = false;
  };
  if (back) say('Battleflame is not on this phone yet.');
  $('open').onclick = () => {
    if (!/android/i.test(navigator.userAgent)) say('Open this link on your Android phone.');
  };
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(here);
      $('copy').textContent = 'Copied';
    } catch {
      prompt('Copy this link', here);
    }
  };
}
addEventListener('hashchange', () => location.reload());
