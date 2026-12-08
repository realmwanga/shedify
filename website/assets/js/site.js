/* Shared header, footer, product modal, quote form and toasts for the public site. */
(function () {
  const page = document.body.dataset.page || '';
  
  const header = `
  <div class="announce">Now booking <b>spring 2027</b> deliveries &nbsp;·&nbsp; Design your shed online, get your price within one business day</div>
  <header class="site-header"><div class="container nav" id="nav">
    <a class="brand" href="index.html"><img src="assets/img/logo-color.png" alt="Shedify"><span class="brand-tag">Built &amp; delivered<br>on a trailer</span></a>
    <nav class="nav-links">
      <a href="catalog.html" class="${page === 'catalog' ? 'active' : ''}">Shop sheds</a>
      <a href="design.html" class="${page === 'design' ? 'active' : ''}">Design your own</a>
      <a href="index.html#how">How it works</a>
      <a href="index.html#family">Family builds</a>
      <a href="index.html#about">About us</a>
          </nav>
    <div class="nav-cta"><a class="btn btn-coral btn-sm" href="#" data-quote>Get a quote</a></div>
    <button class="nav-toggle" aria-label="Menu" onclick="document.getElementById('nav').classList.toggle('open')"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  </div></header>`;
  const footer = `
  <footer class="site-footer"><div class="container">
    <div class="footer-grid">
      <div><img class="logo" src="assets/img/logo-white.png" alt="Shedify"><p>Pre-cut, labelled shed kits delivered on a flatbed trailer and built on your site, by you, your family or a local handyman. Made by a Manitoba builder with 20+ years on the tools.</p></div>
      <div><h4>Shop</h4><a href="catalog.html">All shed kits</a><a href="catalog.html?style=barn">Barn sheds</a><a href="catalog.html?style=workshop">Workshops</a><a href="design.html">Design your own</a></div>
      <div><h4>Help</h4><a href="index.html#how">How delivery works</a><a href="index.html#family">Father &amp; son builds</a><a href="index.html#faq">FAQ</a><a href="index.html#tips">Monthly tips</a></div>
      <div><h4>Contact</h4><a href="#" id="ft-phone"></a><a href="#" id="ft-wa">WhatsApp us</a><a href="#" id="ft-email"></a><span id="ft-area" style="opacity:.8"></span></div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} Shedify · shedifykits.com</span></div>
  </div></footer>
  <div class="modal" id="modal"><div class="modal-box"><button class="modal-close" aria-label="Close">×</button><div id="modal-body"></div></div></div>
  <div class="toast" id="toast"></div>
  ${page === 'design' ? '' : `<a class="wa-float" id="wa-float" target="_blank" href="#" aria-label="Chat with us on WhatsApp"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h3.5l1.5 4.5-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4.5 1.5V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5z"/></svg><span>Chat on WhatsApp</span></a>`}`;
  const h = document.getElementById('site-header'); if (h) h.outerHTML = header;
  const f = document.getElementById('site-footer'); if (f) f.outerHTML = footer;

  const modal = () => document.getElementById('modal');
  window.openModal = html => { if (window._pmViewer) { window._pmViewer.dispose(); window._pmViewer = null; } document.getElementById('modal-body').innerHTML = html; modal().classList.add('open'); document.body.style.overflow = 'hidden'; };
  window.closeModal = () => { if (window._pmViewer) { window._pmViewer.dispose(); window._pmViewer = null; } modal().classList.remove('open'); document.body.style.overflow = ''; };
  document.addEventListener('click', e => {
    if (e.target.matches('.modal-close') || e.target.id === 'modal') closeModal();
    const q = e.target.closest('[data-quote]'); if (q) { e.preventDefault(); openQuote(q.dataset.quote || ''); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  window.toast = msg => { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); };

  /* ---------- design helpers: summary, link, picture, WhatsApp ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEYS = ['style', 'width', 'depth', 'wall', 'trim', 'roof', 'door', 'sideWindows', 'tier'];
  const FLAGS = ['frontWindows', 'shutters', 'ramp', 'loft', 'shelving', 'workbench', 'floorUpgrade', 'factoryPaint'];
  const pick = d => { const o = {}; KEYS.forEach(k => { if (d[k] != null) o[k] = d[k]; }); FLAGS.forEach(k => { o[k] = !!d[k]; }); if (d.town) o.town = d.town; if (d.model) o.model = d.model; return o; };
  window.designLink = d => { const q = new URLSearchParams(); KEYS.forEach(k => { if (d[k] != null) q.set(k, d[k]); }); FLAGS.forEach(k => { if (d[k]) q.set(k, 1); }); const base = location.href.replace(/[^/]*([?#].*)?$/, ''); return base + 'design.html?' + q; };
  window.designTitle = d => d.model ? `${d.model} (${d.width}×${d.depth})` : `Custom ${JPF.STYLES[d.style].name} (${d.width}×${d.depth})`;
  window.downloadDesign = d => {
    if (!(window.JPF3D && JPF3D.supported)) { toast('Your browser can\'t make a picture, but the link has every detail.'); return; }
    const a = document.createElement('a'); a.href = JPF3D.image(pick(d), { w: 1400, h: 1050, az: 0.62, el: 0.24 }); a.download = 'my-shedify-shed.png'; document.body.appendChild(a); a.click(); a.remove();
  };
  const summaryHTML = d => `<div class="sum-box"><div class="sum-art">${JPF.drawShed(Object.assign({ scene: 'none', img: { w: 360, h: 270 } }, pick(d)))}</div><div><b>${esc(designTitle(d))}</b><dl>${JPF.describe(d).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div></div>`;
  const bizWA = () => String(Shedify.contact().whatsapp || '').replace(/\D/g, '');
  const waNum = v => { let n = String(v || '').replace(/\D/g, ''); if (n.length === 10) n = '1' + n; return n; };
  const waText = (d, who) => [
    who === 'me' ? `My Shedify shed design: ${designTitle(d)}` : `Hi Shedify! I'd like a quote for the shed I designed: ${designTitle(d)}`,
    ...JPF.describe(d).map(([k, v]) => `• ${k}: ${v}`),
    '', `See it in 3D: ${designLink(d)}`
  ].join('\n');

  /* WhatsApp: send the design to yourself and/or to Shedify. Captures the number as a lead. */
  window.openWhatsApp = function (d) {
    d = pick(d);
    openModal(`<div class="wa-modal">
      <div class="wa-head">${ICON('phone', 22)}<div><span class="eyebrow">WhatsApp</span><h2>Send this design on WhatsApp</h2></div></div>
      <p class="muted">Keep a copy on your phone and send it to us in one tap. We reply on WhatsApp with your delivered price, usually the same day.</p>
      ${summaryHTML(d)}
      <form id="wa-form" class="form-grid">
        <div><label>Your name</label><input name="name" required placeholder="First and last name"></div>
        <div><label>Your WhatsApp number</label><input name="wa" required inputmode="tel" placeholder="(204) 555-1234"></div>
        <div class="full"><label>Town / delivery address</label><input name="town" value="${esc(d.town || '')}" placeholder="e.g. Steinbach, MB"></div>
        <div class="full wa-btns">
          <button class="btn btn-wa" data-to="us">${ICON('phone', 18)} Send to Shedify</button>
          <button class="btn btn-ghost" data-to="me">Send to myself</button>
        </div>
        <p class="full muted" style="font-size:.8rem;margin:0">WhatsApp opens with the message ready. Tip: <a href="#" id="wa-pic">download the picture</a> and attach it too. By sending, you agree we can reply on WhatsApp.</p>
      </form></div>`);
    let lead = null;
    document.getElementById('wa-pic').addEventListener('click', e => { e.preventDefault(); downloadDesign(d); });
    document.getElementById('wa-form').addEventListener('click', ev => {
      const b = ev.target.closest('[data-to]'); if (!b) return;
      ev.preventDefault();
      const f = document.getElementById('wa-form'); if (!f.reportValidity()) return;
      const v = Object.fromEntries(new FormData(f)); const num = waNum(v.wa);
      if (num.length < 11) { toast('Please enter your full WhatsApp number, with area code.'); return; }
      d.town = v.town || d.town;
      const note = b.dataset.to === 'us' ? 'Sent their design to Shedify on WhatsApp.' : 'Sent their design to themselves on WhatsApp.';
      if (!lead) { lead = { ref: Shedify.ref(), sent: {} }; Shedify.lead({ ref: lead.ref, name: v.name, phone: v.wa, whatsapp: num, town: d.town || '', source: 'WhatsApp', interest: designTitle(d), design: d, note }).catch(() => {}); }
      else if (!lead.sent[b.dataset.to]) Shedify.lead({ ref: lead.ref, name: v.name, whatsapp: num, note }).catch(() => {});
      lead.sent[b.dataset.to] = 1;
      window.open(`https://wa.me/${b.dataset.to === 'us' ? bizWA() : num}?text=${encodeURIComponent(waText(Object.assign({}, d, { town: d.town }), b.dataset.to))}`, '_blank');
      b.innerHTML = `${ICON('check', 18)} ${b.dataset.to === 'us' ? 'Sent to Shedify' : 'Sent to you'}`; b.classList.add('done');
    });
  };

  /* Quote request, used by every "Get a quote" button */
  window.openQuote = function (modelId, design) {
    const m = JPF.MODELS.find(x => x.id === modelId);
    const d = design ? pick(design) : m ? Object.assign(pick(m), { model: m.name }) : null;
    openModal(`<div style="padding:2.4rem">
      <span class="eyebrow">Free quote</span>
      <h2 style="font-size:1.9rem">Get your delivered price</h2>
      <p class="muted">Send us your shed and we'll reply within one business day with your price, delivered to your yard, and a delivery date.</p>
      ${d ? summaryHTML(d) : ''}
      <form id="quote-form" class="form-grid" style="margin-top:1rem">
        <div><label>Your name</label><input name="name" required placeholder="First and last name"></div>
        <div><label>Mobile / WhatsApp</label><input name="phone" inputmode="tel" placeholder="(204) 555-…"></div>
        <div><label>Email</label><input name="email" type="email" required placeholder="you@example.com"></div>
        <div><label>Town / delivery address</label><input name="town" required value="${esc(d && d.town || '')}" placeholder="e.g. Steinbach, MB"></div>
        ${d ? '' : `<div class="full"><label>What are you looking for?</label><input name="interest" placeholder="Style, size, or what you'll use it for"></div>`}
        <div><label>How did you hear about us?</label><select name="source"><option>Facebook Marketplace</option><option>Google search</option><option>Kijiji</option><option>Friend or family</option><option>Saw a Shedify shed</option><option>Other</option></select></div>
        <div><label>Who's building it?</label><select name="builder"><option>Me and my son / daughter</option><option>Me and a friend</option><option>I'd like a local handyman</option><option>Not sure yet</option></select></div>
        <div class="full"><label>Anything else?</label><textarea name="notes" rows="3" placeholder="Site access, timing, questions…"></textarea></div>
        <label class="full" style="font-weight:500;display:flex;gap:.6rem;align-items:center"><input type="checkbox" name="wapref" style="width:18px;height:18px"> Reply to me on WhatsApp</label>
        <label class="full" style="font-weight:500;display:flex;gap:.6rem;align-items:center;margin-top:-.4rem"><input type="checkbox" name="news" checked style="width:18px;height:18px"> Send me the monthly shed tips &amp; tricks</label>
        <div class="full"><button class="btn btn-coral btn-block">Send my request</button></div>
        ${d ? `<div class="full or-wa"><span>or</span><button type="button" class="btn btn-wa btn-block" id="q-wa">${ICON('phone', 18)} Send it on WhatsApp instead</button></div>` : ''}
      </form></div>`);
    const qwa = document.getElementById('q-wa'); if (qwa) qwa.addEventListener('click', () => openWhatsApp(d));
    document.getElementById('quote-form').addEventListener('submit', async ev => {
      ev.preventDefault();
      const btn = ev.target.querySelector('.btn-coral'); if (btn.disabled) return;
      const v = Object.fromEntries(new FormData(ev.target));
      const src = { 'Google search': 'Google Ads', 'Friend or family': 'Referral', 'Saw a Shedify shed': 'Referral' }[v.source] || v.source;
      if (d) d.town = v.town;
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        await Shedify.lead({ ref: Shedify.ref(), name: v.name, email: v.email, phone: v.phone, whatsapp: v.wapref && v.phone ? waNum(v.phone) : '', town: v.town, source: design ? 'Website designer' : src, interest: d ? designTitle(d) : (v.interest || 'General enquiry'), design: d, note: `Builder: ${v.builder}.${v.wapref ? ' Prefers WhatsApp.' : ''} ${v.notes || ''}`.trim(), news: !!v.news });
      } catch (er) {
        btn.disabled = false; btn.textContent = 'Send my request';
        toast(`Sorry, that didn't go through. Please try again, or WhatsApp us${d ? ' with the button below' : ''}.`); return;
      }
      document.getElementById('modal-body').innerHTML = `<div style="padding:3rem;text-align:center"><div style="width:64px;height:64px;border-radius:50%;background:var(--sand);color:var(--navy);display:grid;place-items:center;margin:0 auto 1rem">${ICON('check', 30)}</div><h2>Thanks, ${esc(v.name.split(' ')[0])}!</h2><p class="muted">Your request is in. We'll be in touch within one business day with your delivered price.</p><button class="btn btn-navy" onclick="closeModal()">Done</button></div>`;
    });
  };

  /* Product detail modal */
  window.openProduct = function (id) {
    const m = JPF.MODELS.find(x => x.id === id); if (!m) return;
    const st = JPF.STYLES[m.style];
    const days = m.sqft <= 100 ? 'One weekend (2 people)' : m.sqft <= 160 ? 'Two weekends (2 people)' : '2–3 weekends, or hire a handyman';
    const win = JPF.measure(m).windows;
    openModal(`<div class="pm">
      <div class="art">${window.JPF3D && JPF3D.supported ? `<div class="viewer-wrap" id="pm-viewer"></div><div class="drag-hint"><span data-icon="rotate" data-size="15"></span>Drag to turn · scroll to zoom</div>` : JPF.drawShed(Object.assign({}, m, { scene: 'none' }))}</div>
      <div class="info">
        <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.6rem">${m.tags.map(t => `<span class="tag ${t.includes('Father') ? 'gold' : t === 'New' ? 'coral' : ''}">${t}</span>`).join('')}<span class="tag outline">${st.name}</span></div>
        <h2 style="font-size:2rem;margin-bottom:.3rem">${m.name}</h2>
        <p class="muted">${m.blurb}</p>
        <table class="spec-table">
          <tr><td>Size</td><td><b>${m.width}′ × ${m.depth}′</b> (${m.sqft} sq ft)</td></tr>
          <tr><td>Door</td><td>${JPF.DOOR_NAMES[m.door]}</td></tr>
          <tr><td>Windows</td><td>${win || 'None'}${m.shutters && win ? ' with shutters' : ''}</td></tr>
          <tr><td>Colours</td><td>${JPF.colorName('walls', m.wall)} walls, ${JPF.colorName('trim', m.trim)} trim, ${JPF.colorName('roof', m.roof)}</td></tr>
          <tr><td>Build time</td><td>${days}</td></tr>
          <tr><td>Fits on</td><td>One standard flatbed trailer</td></tr>
        </table>
        <b style="color:var(--navy)">What's in the kit</b>
        <ul class="kit-list"><li>Pre-cut, numbered framing</li><li>Floor system &amp; treated skids</li><li>Siding panels, primed</li><li>Roof trusses &amp; sheathing</li><li>Shingles or metal roofing</li><li>Doors, hinges &amp; hardware</li><li>Windows</li><li>Picture-by-picture build guide</li></ul>
        <div style="display:flex;gap:.6rem;flex-wrap:wrap">
          <button class="btn btn-coral" data-quote="${m.id}">Get a quote</button>
          <a class="btn btn-ghost" href="design.html?model=${m.id}">Customize it</a>
          <button class="btn btn-wa-ghost" onclick="openWhatsApp(Object.assign({}, JPF.MODELS.find(x => x.id === '${m.id}'), { model: '${m.name.replace(/'/g, "\\'")}' }))">${ICON('phone', 16)} WhatsApp</button>
        </div>
      </div></div>`);
    const pv = document.getElementById('pm-viewer');
    if (pv) window._pmViewer = JPF3D.viewer(pv, Object.assign({}, m, { scene: 'none' }), { autoRotate: true, autoRotateSpeed: 0.7, zoom: 0.92 });
    if (window.fillIcons) fillIcons();
  };

  window.productCard = function (m) {
    const tagCls = t => t.includes('Father') ? 'gold' : t === 'New' ? 'coral' : '';
    return `<article class="card" onclick="openProduct('${m.id}')">
      <div class="art"><div class="tags">${m.tags.map(t => `<span class="tag ${tagCls(t)}">${t}</span>`).join('')}</div>${JPF.drawShed(Object.assign({}, m, { scene: 'none' }))}</div>
      <div class="body">
        <h3>${m.name}</h3>
        <div class="spec">${JPF.STYLES[m.style].name} · ${m.width}′×${m.depth}′ · ${JPF.DOOR_NAMES[m.door].replace(' (Z-brace)', '')}</div>
        <div class="price-row"><span class="card-cta">View &amp; get a quote →</span>
          <div class="swatches"><span class="swatch" style="background:${JPF.colorHex('walls', m.wall)}"></span><span class="swatch" style="background:${JPF.colorHex('trim', m.trim)}"></span><span class="swatch" style="background:${JPF.colorHex('roof', m.roof)}"></span></div></div>
      </div></article>`;
  };

  /* contact details: shown right away from config, then refreshed from the CRM settings */
  const fillContact = () => {
    const c = Shedify.contact(), wa = `https://wa.me/${bizWA()}?text=${encodeURIComponent('Hi Shedify! I have a question about a shed.')}`;
    const set = (id, text, href) => { const el = document.getElementById(id); if (el) { if (text != null) el.textContent = text; if (href) el.href = href; } };
    set('wa-float', null, wa); set('ft-wa', null, wa);
    set('ft-phone', c.phone || '', c.phone ? 'tel:' + String(c.phone).replace(/[^\d+]/g, '') : '#');
    set('ft-email', c.email || '', c.email ? 'mailto:' + c.email : '#');
    set('ft-area', c.area || '');
    document.querySelectorAll('[data-contact]').forEach(el => { const k = el.dataset.contact; if (k === 'wa') el.href = wa; else if (c[k]) { el.textContent = c[k]; if (k === 'email') el.href = 'mailto:' + c.email; if (k === 'phone') el.href = 'tel:' + String(c.phone).replace(/[^\d+]/g, ''); } });
  };
  fillContact(); Shedify.ready.then(fillContact);
  // newsletter forms
  document.querySelectorAll('[data-newsletter]').forEach(fm => fm.addEventListener('submit', e => {
    e.preventDefault(); const email = fm.querySelector('input[type=email]').value;
    Shedify.subscribe(email, 'Website footer').then(() => { fm.reset(); toast('You\'re in! First tips email arrives the first Tuesday of the month.'); }).catch(() => toast('Sorry, that didn\'t go through. Please try again in a minute.'));
  }));
})();
