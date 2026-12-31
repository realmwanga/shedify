/* Shedify website → CRM connection.
   Sends quote requests, WhatsApp leads and newsletter sign-ups to Pete's CRM,
   and loads the public contact details Pete sets there.
   Also counts visits and design tool use for the CRM's "Website visitors" page. */
(function (global) {
  /* Some ad blockers stop track.js. The site must still work without it. */
  if (!global.Track) global.Track = { source: () => '', summary: () => '', visit: () => ({}), lead() {}, contact() {}, designStart() {}, designDownload() {} };
  const CFG = global.SHEDIFY || {};
  const base = () => String(CFG.CRM_URL || '').replace(/\/$/, '');
  const CKEY = 'shedify_contact_2';
  let contact = Object.assign({}, CFG.contact || {});
  try { Object.assign(contact, JSON.parse(localStorage.getItem(CKEY) || '{}')); } catch (e) {}

  async function post(kind, data) {
    const res = await fetch(base() + '/api/submit.php', {
      method: 'POST', headers: { 'Content-Type': 'text/plain' }, // simple request: no CORS preflight
      body: JSON.stringify(Object.assign({ kind, page: location.pathname.split('/').pop() || 'index.html', hp: '' }, data))
    });
    let out = {}; try { out = await res.json(); } catch (e) {}
    if (!res.ok || !out.ok) throw new Error(out.error || 'Could not send');
    return out;
  }
  const ref = () => 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  /* ---------- visit counter ----------
     A random number kept in this browser tells visits apart. No name, phone number or address goes with it.
     Opening any page with ?count=off stops counting this browser, ?count=on starts again. */
  const rnd = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };
  const PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase().replace(/^([a-z0-9-]+)$/, '$1.html');
  const wants = new URLSearchParams(location.search).get('count');
  let me = null;
  try {
    if (wants === 'off') { localStorage.setItem('shedify_nocount', '1'); localStorage.removeItem('shedify_vid'); localStorage.removeItem('shedify_visit'); } else if (wants === 'on') localStorage.removeItem('shedify_nocount');
    if (!localStorage.getItem('shedify_nocount') && !navigator.webdriver) {
      const old = localStorage.getItem('shedify_vid');
      me = { v: old || rnd(), isNew: !old };
      if (!old) localStorage.setItem('shedify_vid', me.v);
    }
  } catch (e) { me = null; } // private mode with storage off: not counted
  const visitId = () => { // a new visit starts after 30 quiet minutes
    let s = null; try { s = JSON.parse(localStorage.getItem('shedify_visit') || 'null'); } catch (e) {}
    if (!s || !s.id || Date.now() - s.at > 18e5) s = { id: rnd() };
    s.at = Date.now(); try { localStorage.setItem('shedify_visit', JSON.stringify(s)); } catch (e) {}
    return s.id;
  };
  const device = () => { const u = navigator.userAgent, touch = navigator.maxTouchPoints > 1; return /iPad|Tablet/i.test(u) || (/Android/i.test(u) && !/Mobile/i.test(u)) || (/Macintosh/.test(u) && touch) ? 'tablet' : /Mobi|iPhone|Android/i.test(u) ? 'phone' : 'computer'; };
  const sentOnce = {};
  /* x: { d: design, postal, town (as typed; the server keeps only the area), kit, sec, once } */
  function count(n, x) {
    if (!me) return; x = x || {};
    if (x.once) { if (sentOnce[n]) return; sentOnce[n] = 1; }
    try {
      const d = x.d ? Object.assign({}, x.d) : undefined; if (d) { x.town = x.town || d.town; delete d.town; }
      const body = JSON.stringify(Object.assign({ n, v: me.v, s: visitId(), p: PAGE, dev: device(), new: me.isNew ? 1 : 0, d, postal: x.postal, town: x.town, kit: x.kit, sec: x.sec }, Track.visit()));
      const url = base() + '/api/pulse.php';
      if (!(navigator.sendBeacon && navigator.sendBeacon(url, body))) fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {});
    } catch (e) {}
  }
  count('view');
  let from = document.hidden ? 0 : Date.now();
  const stop = () => { const sec = from ? Math.min(600, Math.round((Date.now() - from) / 1000)) : 0; from = 0; if (sec > 0) count('time', { sec }); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else from = Date.now(); });
  global.addEventListener('pagehide', stop);
  global.addEventListener('pageshow', e => { if (e.persisted && !from) from = Date.now(); });
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'), h = a ? a.getAttribute('href') : '';
    if (/^tel:/.test(h)) count('call'); else if (/^mailto:/.test(h)) count('email'); else if (/^https:\/\/wa\.me\//.test(h)) count('wa_chat');
  }, true);

  const API = {
    count,
    countChange: wants === 'off' || wants === 'on' ? wants : '',
    contact: () => contact,
    ref,
    /* lead: { ref, name, email, phone, whatsapp, town, source, interest, design, note } */
    lead: l => post('lead', l),
    subscribe: (email, source) => post('subscribe', { email, source }),
    ready: fetch(base() + '/api/public.php', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
      if (j && j.contact) { Object.keys(j.contact).forEach(k => { if (j.contact[k]) contact[k] = j.contact[k]; }); try { localStorage.setItem(CKEY, JSON.stringify(contact)); } catch (e) {} }
      return contact;
    }).catch(() => contact)
  };
  global.Shedify = API;
})(window);
