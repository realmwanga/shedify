/* Shedify ad tracking.
   1. Remembers which ad or link brought a visitor here, so each quote request in the CRM shows it.
   2. Loads the Google tag and the Meta (Facebook) Pixel, but only once their IDs are filled in config.js.
   Reported: a quote request sent, a tap on the phone / WhatsApp / email link, a design started and a design downloaded.
   Never put a name, phone number, email or postal code in these. */
(function (global) {
  const T = (global.SHEDIFY || {}).TRACKING || {};
  const KEY = 'shedify_from', KEEP_DAYS = 90;
  const FIELDS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid'];

  /* ---------- where did this visitor come from? The latest ad click wins and is kept for 90 days. ---------- */
  let from = null;
  try { from = JSON.parse(localStorage.getItem(KEY) || 'null'); if (from && Date.now() - from.at > KEEP_DAYS * 864e5) from = null; } catch (e) {}
  const q = new URLSearchParams(location.search), hit = {};
  FIELDS.forEach(k => { const v = (q.get(k) || '').replace(/[\x00-\x1f<>]/g, '').slice(0, 200); if (v) hit[k] = v; });
  const loc = q.get('loc') || ''; if (/^\d{1,12}$/.test(loc)) hit.loc = loc; // the place Google says the ad was tapped, as a Google location ID
  let ref = ''; try { const h = document.referrer ? new URL(document.referrer).hostname : ''; if (h && h !== location.hostname) ref = h.replace(/^www\./, ''); } catch (e) {}
  if (Object.keys(hit).length || !from) {
    from = Object.assign({ at: Date.now(), page: location.pathname.split('/').pop() || 'index.html', ref }, hit);
    try { localStorage.setItem(KEY, JSON.stringify(from)); } catch (e) {}
  }

  const source = () => {
    const s = (from.utm_source || '').toLowerCase(), paid = /cpc|ppc|paid|ads?$/.test((from.utm_medium || '').toLowerCase());
    if (from.gclid || from.gbraid || from.wbraid || (s === 'google' && paid)) return 'Google Ads';
    if (/^(facebook|fb|instagram|ig|meta)$/.test(s)) return paid ? 'Facebook Ads' : 'Facebook';
    if (s) return s.slice(0, 40);
    if (from.fbclid || /facebook|instagram/.test(from.ref)) return 'Facebook';
    if (/(^|\.)google\./.test(from.ref)) return 'Google search';
    return '';
  };
  const summary = () => {
    if (!source()) return '';
    const bits = [`Came from: ${source()}`];
    [['utm_campaign', 'campaign'], ['utm_content', 'ad'], ['utm_term', 'keyword'], ['utm_medium', 'type']].forEach(([k, n]) => { if (from[k]) bits.push(`${n}: ${from[k]}`); });
    bits.push(`first page: ${from.page}`);
    ['gclid', 'gbraid', 'wbraid', 'fbclid'].forEach(k => { if (from[k]) bits.push(`${k}: ${from[k]}`); });
    return bits.join(' · ');
  };

  /* ---------- tags: nothing is loaded until an ID is set ---------- */
  const okId = (v, re) => (re.test(String(v || '').trim()) ? String(v).trim() : '');
  const gTag = okId(T.GOOGLE_TAG_ID, /^(G|GT|AW)-[A-Z0-9]+$/i);
  const lead = okId(T.GOOGLE_ADS_LEAD, /^AW-\d+\/[\w-]+$/), call = okId(T.GOOGLE_ADS_CONTACT, /^AW-\d+\/[\w-]+$/);
  const pixel = okId(T.META_PIXEL_ID, /^\d{6,20}$/);
  const gIds = [...new Set([gTag, lead.split('/')[0], call.split('/')[0]].filter(Boolean))];
  const script = src => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.appendChild(s); };
  if (gIds.length) {
    global.dataLayer = global.dataLayer || [];
    global.gtag = function () { global.dataLayer.push(arguments); };
    gtag('js', new Date()); gIds.forEach(id => gtag('config', id));
    script('https://www.googletagmanager.com/gtag/js?id=' + gIds[0]);
  }
  if (pixel) {
    const n = global.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    global._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    script('https://connect.facebook.net/en_US/fbevents.js');
    fbq('init', pixel); fbq('track', 'PageView');
  }

  const once = {};
  const Track = {
    source, summary,
    /* for the visit counter in api.js */
    visit: () => ({ src: source() || from.ref || '', cmp: from.utm_campaign || '', ad: from.utm_content || '', loc: from.loc || '' }),
    /* A quote request reached us. id is the request's own reference, so it is never counted twice. */
    lead(id, how) {
      if (once[id]) return; once[id] = 1;
      if (gIds.length) { gtag('event', 'generate_lead', { method: how }); if (lead) gtag('event', 'conversion', { send_to: lead, transaction_id: id }); }
      if (pixel) fbq('track', 'Lead', { content_name: how }, { eventID: id });
    },
    contact(method) {
      if (gIds.length) { gtag('event', 'contact', { method }); if (call && method === 'phone') gtag('event', 'conversion', { send_to: call }); }
      if (pixel) fbq('track', 'Contact', { content_name: method });
    },
    designStart() {
      if (once.design) return; once.design = 1;
      if (gIds.length) gtag('event', 'design_start');
      if (pixel) fbq('track', 'CustomizeProduct');
    },
    designDownload() {
      if (once.download) return; once.download = 1;
      if (gIds.length) gtag('event', 'design_download');
      if (pixel) fbq('trackCustom', 'DesignDownload');
    }
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    const h = a.getAttribute('href');
    if (/^tel:/.test(h)) Track.contact('phone'); else if (/^mailto:/.test(h)) Track.contact('email'); else if (/^https:\/\/wa\.me\//.test(h)) Track.contact('whatsapp');
  }, true);
  global.Track = Track;
})(window);
