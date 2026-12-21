/**
 * In-app browsers (Instagram, X, Facebook, LinkedIn, TikTok, Snapchat and plain app WebViews)
 * keep their own cookie jar. A page made inside one is owned only there, so opening the same
 * link later in Chrome or Safari shows the answer screen instead of the owner's answers.
 * The site refuses to run inside them and sends people to their real browser.
 */

const APP_MARKERS =
  /Instagram|FBAN|FBAV|FB_IAB|FBIOS|FB4A|Twitter|TwitterAndroid|LinkedInApp|Snapchat|musical_ly|BytedanceWebview|TikTok|Threads|Barcelona|Pinterest|Line\/|MicroMessenger|; wv\)/i;

export type InApp = { platform: "android" | "ios" | "other" };

export function detectInApp(ua: string | null): InApp | null {
  if (!ua) return null;
  // Link-preview crawlers (Twitterbot, facebookexternalhit, LinkedInBot...) must still see the real page and card.
  if (/bot\b|bot\/|crawler|spider|externalhit|preview|embedly|slurp/i.test(ua)) return null;
  const android = /Android/i.test(ua);
  const ios = /iPhone|iPad|iPod/i.test(ua);
  // An iOS WebView sends "Mobile/..." without the "Safari/..." token that every real iOS browser sends.
  const iosWebView = ios && /Mobile\//.test(ua) && !/Safari\//.test(ua);
  if (!APP_MARKERS.test(ua) && !iosWebView) return null;
  return { platform: android ? "android" : ios ? "ios" : "other" };
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** The screen shown inside an in-app browser. `target` is the full https URL to open outside. */
export function escapePage(target: string, inApp: InApp): string {
  const u = new URL(target);
  const hostPath = `${u.host}${u.pathname}${u.search}`;
  const intent = `intent://${hostPath}#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(target)};end`;
  const safari = `x-safari-https://${hostPath}`;
  const open = inApp.platform === "android" ? intent : inApp.platform === "ios" ? safari : target;
  const label = inApp.platform === "android" ? "Open in Chrome" : inApp.platform === "ios" ? "Open in Safari" : "Open in your browser";
  const how =
    inApp.platform === "ios"
      ? "If nothing happens, tap ••• or the compass icon, then Open in Safari."
      : "If nothing happens, tap ⋮ at the top, then Open in browser.";
  const display = `${u.host}${u.pathname}`;

  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f6f3ee">
<meta name="robots" content="noindex">
<title>Open in your browser</title>
<style>
  *{box-sizing:border-box;margin:0}
  body{min-height:100dvh;display:flex;flex-direction:column;justify-content:center;gap:20px;padding:32px 24px;
    background:#f6f3ee;color:#1c1917;font-family:"Bricolage Grotesque",system-ui,sans-serif}
  .brand{position:absolute;top:24px;left:24px;font-weight:700;color:#c2410c}
  h1{font-size:30px;line-height:1.15;font-weight:700}
  p{font-size:17px;line-height:1.45;color:#57534e}
  a.go,button{display:block;width:100%;padding:16px;border:0;border-radius:14px;font:inherit;font-size:17px;
    font-weight:700;text-align:center;text-decoration:none;cursor:pointer}
  a.go{background:#c2410c;color:#fff}
  button{background:#ebe5dc;color:#1c1917}
  .link{font-size:15px;color:#57534e;word-break:break-all}
</style>
</head><body>
<div class="brand">help me get better</div>
<h1>Open this in your browser</h1>
<p>This app's browser forgets your page. Your browser keeps it.</p>
<a class="go" id="go" href="${esc(open)}">${label}</a>
<p>${how}</p>
<button id="copy" type="button">Copy link</button>
<div class="link">${esc(display)}</div>
<script>
  var target=${JSON.stringify(target)};
  document.getElementById("copy").onclick=function(){
    var b=this;
    function done(){b.textContent="Copied. Paste it in your browser."}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(target).then(done,fallback)}else{fallback()}
    function fallback(){var t=document.createElement("textarea");t.value=target;document.body.appendChild(t);t.select();
      try{document.execCommand("copy");done()}catch(e){}document.body.removeChild(t)}
  };
  ${inApp.platform === "android" ? `setTimeout(function(){location.href=${JSON.stringify(intent)}},300);` : ""}
</script>
</body></html>`;
}
