/* Shared header, footer, product modal, quote form and toasts for the public site. */
(function () {
  const page = document.body.dataset.page || '';
  
  /* Pages of the site: [file, title shown in the Back bar] */
  const PAGES = { home: ['index.html', 'Home'], design: ['design.html', 'Design your shed'], catalog: ['catalog.html', 'Ready-made kits'], save: ['save.html', 'How you save'], pete: ['about.html', 'Meet Pete Fehr'], family: ['family.html', 'Build it together'], faq: ['faq.html', 'Questions'], winnipeg: ['winnipeg-sheds.html', 'Shed kits in Winnipeg'], privacy: ['privacy.html', 'Privacy'], notfound: ['404.html', 'Page not found'] };
  const NAV = ['design', 'catalog', 'save', 'pete', 'family', 'faq'];
  const NAVNAME = { design: 'Design your shed', catalog: 'Ready-made kits', save: 'How you save', pete: 'Meet Pete Fehr', family: 'Build it together', faq: 'FAQ' };
  const AD = page === 'winnipeg'; // the ad landing page: lighter header, form on the page
  const header = `
  ${AD ? '' : `<div class="announce"><b>Spring 2027:</b> build slots are limited and go first come, first served. <a href="#" data-quote data-spring="1">Hold my spot →</a></div>`}
  <header class="site-header"><div class="container nav" id="nav">
    <a class="brand" href="index.html"><img src="assets/img/logo-color.png" alt="Shedify home"></a>
    <nav class="nav-links">
      ${(AD ? [] : NAV).map(k => `<a href="${PAGES[k][0]}" class="${page === k ? 'active' : ''}">${NAVNAME[k]}</a>`).join('')}
      <a href="#" class="nav-mobile-cta" data-quote>Get a quote</a>
    </nav>
    <a class="nav-phone" data-contact="phone" href="#"></a>
    <div class="nav-cta"><a class="btn btn-coral btn-sm" href="#" data-quote>Get a quote</a></div>
    <button class="nav-toggle"${AD ? ' hidden' : ''} aria-label="Menu" onclick="document.getElementById('nav').classList.toggle('open')"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  </div></header>
  ${page && page !== 'home' && page !== 'design' && !AD ? `<div class="backbar"><div class="container"><a class="back-link" href="index.html" data-back>${'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>'}Back</a><span class="crumbs"><a href="index.html">Home</a> / <b>${(PAGES[page] || ['', ''])[1]}</b></span></div></div>` : ''}`;
  const footer = `
  <footer class="site-footer"><div class="container">
    <div class="footer-grid">
      <div><img class="logo" src="assets/img/logo-white.png" alt="Shedify"><p>Design your own shed online. Pete Fehr cuts every piece by hand and delivers the kit to your yard in Winnipeg and area, ready for you to build.</p>
        <form class="foot-news" data-newsletter><label for="fn-email">Monthly shed tips by email</label><div><input id="fn-email" type="email" required placeholder="Your email"><button class="btn btn-coral btn-sm">Sign up</button></div></form></div>
      <div><h4>Your shed</h4><a href="design.html">Design your shed</a><a href="catalog.html">Ready-made kits</a><a href="winnipeg-sheds.html">Shed kits in Winnipeg</a><a href="#" data-quote>Get a quote</a><a href="#" data-quote data-spring="1">Hold a spring 2027 slot</a></div>
      <div><h4>Why Shedify</h4><a href="save.html">How you save</a><a href="about.html">Meet Pete Fehr</a><a href="family.html">Build it together</a><a href="faq.html">Questions</a></div>
      <div><h4>Contact</h4><a href="#" id="ft-phone"></a><a href="#" id="ft-wa">WhatsApp us</a><a href="#" id="ft-email"></a><span id="ft-area" style="opacity:.8"></span></div>
    </div>
    <div class="footer-bottom"><span>© ${new Date().getFullYear()} Shedify · shedifykits.com</span><a href="privacy.html">Privacy</a></div>
  </div></footer>
  <div class="modal" id="modal"><div class="modal-box"><button class="modal-close" aria-label="Close">×</button><div id="modal-body"></div></div></div>
  <div class="toast" id="toast"></div>
${page === 'design' ? '' : `<a class="call-float" data-contact="phone-href" href="#">${ICON('phone', 20)}<span>Call <b data-contact="phone-text"></b></span></a>
  <div class="callbar"><a class="btn btn-navy" data-contact="phone-href" href="#">${ICON('phone', 18)} Call</a><a class="btn btn-coral" href="#" data-quote>Get a quote</a></div>`}`;
  if (page !== 'design') document.body.classList.add('has-callbar');
  const h = document.getElementById('site-header'); if (h) h.outerHTML = header;
  const f = document.getElementById('site-footer'); if (f) f.outerHTML = footer;

  const modal = () => document.getElementById('modal');
  window.openModal = html => { if (window._pmViewer) { window._pmViewer.dispose(); window._pmViewer = null; } document.getElementById('modal-body').innerHTML = html; modal().classList.add('open'); document.body.style.overflow = 'hidden'; };
  window.closeModal = () => { if (window._pmViewer) { window._pmViewer.dispose(); window._pmViewer = null; } modal().classList.remove('open'); document.body.style.overflow = ''; };
  document.addEventListener('click', e => {
    if (e.target.matches('.modal-close') || e.target.id === 'modal') closeModal();
    const q = e.target.closest('[data-quote]'); if (q) { e.preventDefault(); document.getElementById('nav').classList.remove('open'); const pf = document.getElementById('page-quote'); if (pf && !q.dataset.quote) { goToForm(pf, q.dataset.want); return; } openQuote(q.dataset.quote || '', null, { spring: !!q.dataset.spring }); }
    const bk = e.target.closest('[data-back]');
    if (bk) { let same = false; try { same = !!document.referrer && new URL(document.referrer).origin === location.origin && !/\/404\.html$/.test(document.referrer); } catch (er) {} if (same && history.length > 1) { e.preventDefault(); history.back(); } }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  /* On a page that has its own quote form, "Get a quote" goes to that form. */
  const goToForm = (f, want) => { if (want && f.elements.interest) f.elements.interest.value = want; f.closest('.quote-card').scrollIntoView({ behavior: 'smooth', block: 'center' }); const n = f.elements.name; if (n) setTimeout(() => n.focus({ preventScroll: true }), 450); };

  window.toast = msg => { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3200); };

  /* ---------- design helpers: summary, link, picture, WhatsApp ---------- */
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEYS = ['style', 'width', 'depth', 'wall', 'trim', 'roof', 'door', 'sideWindows', 'tier'];
  const FLAGS = ['doorWindow', 'frontWindows', 'shutters', 'ramp', 'loft', 'shelving', 'workbench', 'floorUpgrade', 'factoryPaint'];
  const pick = d => { const o = {}; KEYS.forEach(k => { if (d[k] != null) o[k] = d[k]; }); FLAGS.forEach(k => { o[k] = !!d[k]; }); if (d.town) o.town = d.town; if (d.model) o.model = d.model; return o; };
  window.designLink = d => { const q = new URLSearchParams(); KEYS.forEach(k => { if (d[k] != null) q.set(k, d[k]); }); FLAGS.forEach(k => { if (d[k]) q.set(k, 1); }); const base = location.href.replace(/[^/]*([?#].*)?$/, ''); return base + 'design.html?' + q; };
  window.designTitle = d => d.model ? `${d.model} (${d.width}×${d.depth})` : `Custom ${JPF.STYLES[d.style].name} (${d.width}×${d.depth})`;
  window.downloadDesign = d => {
    if (!(window.JPF3D && JPF3D.supported)) { toast('Your browser can\'t make a picture, but the link has every detail.'); return; }
    const a = document.createElement('a'); a.href = JPF3D.image(pick(d), { w: 1400, h: 1050, az: 0.62, el: 0.24 }); a.download = 'my-shedify-shed.png'; document.body.appendChild(a); a.click(); a.remove();
    Shedify.count('picture', { d: pick(d) }); Track.designDownload();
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
        <div class="full"><label>Town or postal code</label><input name="town" value="${esc(d.town || '')}" placeholder="e.g. Selkirk or R1A 2B3"></div>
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
      if (!lead) { lead = { ref: Shedify.ref(), sent: {} }; Shedify.lead({ ref: lead.ref, name: v.name, phone: v.wa, whatsapp: num, town: d.town || '', loc: Track.visit().loc, source: Track.source() || 'WhatsApp', interest: designTitle(d), design: d, note: [note, Track.summary()].filter(Boolean).join('\n') }).then(() => { if (b.dataset.to === 'us') Track.lead(lead.ref, 'WhatsApp'); }).catch(() => {}); }
      else if (!lead.sent[b.dataset.to]) Shedify.lead({ ref: lead.ref, name: v.name, whatsapp: num, note }).then(() => { if (b.dataset.to === 'us') Track.lead(lead.ref, 'WhatsApp'); }).catch(() => {});
      if (!lead.sent[b.dataset.to]) Shedify.count(b.dataset.to === 'us' ? 'wa_us' : 'wa_self', { d });
      lead.sent[b.dataset.to] = 1;
      window.open(`https://wa.me/${b.dataset.to === 'us' ? bizWA() : num}?text=${encodeURIComponent(waText(Object.assign({}, d, { town: d.town }), b.dataset.to))}`, '_blank');
      b.innerHTML = `${ICON('check', 18)} ${b.dataset.to === 'us' ? 'Sent to Shedify' : 'Sent to you'}`; b.classList.add('done');
    });
  };

  /* The four-field quote form, shared by the pop-up and the Winnipeg page. */
  const quoteFields = (d, opts, id) => `
      <form id="${id}" class="form-grid qform" style="margin-top:1rem" novalidate>
        <div><label for="${id}-name">Your name <span class="req">*</span></label><input id="${id}-name" name="name" required autocomplete="name" placeholder="First and last name"></div>
        <div><label for="${id}-phone">Phone <span class="req">*</span></label><input id="${id}-phone" name="phone" required type="tel" autocomplete="tel" inputmode="tel" placeholder="(204) 555-1234"></div>
        <div><label for="${id}-email">Email <span class="opt-l">optional</span></label><input id="${id}-email" name="email" type="email" autocomplete="email" placeholder="you@example.com"></div>
        <div><label for="${id}-postal">Postal code <span class="opt-l">optional</span></label><input id="${id}-postal" name="postal" autocomplete="postal-code" autocapitalize="characters" maxlength="10" placeholder="R3C 1A5"></div>
        <div class="full"><label for="${id}-interest">${d ? 'Anything else? <span class="opt-l">optional</span>' : 'What are you looking for?'}</label><textarea id="${id}-interest" name="interest" rows="2" placeholder="${d ? 'Anything we should know?' : 'e.g. 8×12 shed for the mower and tools, delivered to Selkirk'}"></textarea></div>
        ${opts.spring ? '<input type="hidden" name="spring" value="1">' : ''}
        <input name="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <p class="full form-err" role="alert" hidden></p>
        <div class="full"><button class="btn btn-coral btn-block">Send my request</button><p class="form-fine">We use this to reply with your price. <a href="privacy.html">Privacy</a></p></div>
        ${d ? `<div class="full or-wa"><span>or</span><button type="button" class="btn btn-wa btn-block" id="q-wa">${ICON('phone', 18)} Send it on WhatsApp instead</button></div>` : ''}
      </form>`;
  function bindQuote(form, o) {
    const d = o.d;
    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      const btn = form.querySelector('.btn-coral'); if (btn.disabled) return;
      const v = Object.fromEntries(new FormData(form));
      const err = form.querySelector('.form-err');
      const bad = !v.name.trim() ? ['name', 'Please add your name.'] : v.phone.replace(/\D/g, '').length < 10 ? ['phone', 'Please add a phone number so Pete Fehr can call you back.'] : v.email && !/^\S+@\S+\.\S+$/.test(v.email) ? ['email', 'That email doesn\'t look right. Fix it or leave it empty.'] : null;
      form.querySelectorAll('.invalid').forEach(x => x.classList.remove('invalid'));
      if (bad) { err.textContent = bad[1]; err.hidden = false; const f = form.querySelector(`[name=${bad[0]}]`); f.classList.add('invalid'); f.focus(); return; }
      err.hidden = true;
      btn.disabled = true; btn.textContent = 'Sending…';
      const id = form._ref = form._ref || Shedify.ref();
      try {
        const note = [v.spring ? 'Wants a spring 2027 slot.' : '', v.interest ? 'Looking for: ' + v.interest.trim() : '', Track.summary() ? `${Track.summary()} · sent from: ${o.source}` : ''].filter(Boolean).join('\n');
        await Shedify.lead({ ref: id, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), whatsapp: waNum(v.phone), town: d && d.town || '', postal: v.postal.trim(), loc: Track.visit().loc, source: Track.source() || o.source, interest: d ? designTitle(d) : (v.interest.trim().slice(0, 120) || 'General enquiry'), design: d, note, news: false, hp: v.hp || '' });
      } catch (er) {
        btn.disabled = false; btn.textContent = 'Send my request';
        err.innerHTML = `Sorry, that didn't go through. Please try again, or call <a href="tel:${esc(telNum())}">${esc(Shedify.contact().phone)}</a>.`; err.hidden = false; return;
      }
      if (!v.hp) { Track.lead(id, o.source); Shedify.count('quote', { d, postal: v.postal }); }
      o.done(`<div style="padding:3rem 1.6rem;text-align:center"><div style="width:64px;height:64px;border-radius:50%;background:var(--sand);color:var(--navy);display:grid;place-items:center;margin:0 auto 1rem">${ICON('check', 30)}</div><h2>Thanks, ${esc(v.name.trim().split(' ')[0])}!</h2><p class="muted">Your request is in${v.spring ? ' and your spring 2027 slot is pencilled in' : ''}. We'll be in touch within one business day with your delivered price.</p>
        <div class="next-steps">${page === 'design' ? '<button class="btn btn-navy" onclick="closeModal()">Keep designing</button>' : '<a class="btn btn-navy" href="design.html">Design a shed</a>'}<a class="btn btn-ghost" href="${page === 'home' ? 'family.html' : 'index.html'}">${page === 'home' ? 'See how the build works' : 'Back to home'}</a></div></div>`);
    });
  }

  /* Quote request, used by every "Get a quote" button */
  window.openQuote = function (modelId, design, opts) {
    opts = opts || {};
    const m = JPF.MODELS.find(x => x.id === modelId);
    const d = design ? pick(design) : m ? Object.assign(pick(m), { model: m.name }) : null;
    openModal(`<div style="padding:2.4rem">
      <span class="eyebrow">${opts.spring ? 'Spring 2027' : 'Free quote'}</span>
      <h2 style="font-size:1.9rem">${opts.spring ? 'Hold your spring 2027 build slot' : 'Get your delivered price'}</h2>
      <p class="muted">${opts.spring ? 'Slots are limited and go first come, first served. Send your details and' : 'Send us your shed and'} we'll reply within one business day with your price, delivered to your yard, and a delivery date. No payment needed now.</p>
      ${d ? '' : `<p style="font-size:.92rem;margin:.4rem 0 0">Have a shed in mind? <a href="design.html">Design it first</a> and the price comes back exact.</p>`}
      ${d ? summaryHTML(d) : ''}
      ${quoteFields(d, opts, 'quote-form')}
      </div>`);
    const qwa = document.getElementById('q-wa'); if (qwa) qwa.addEventListener('click', () => openWhatsApp(d));
    bindQuote(document.getElementById('quote-form'), { d, spring: opts.spring, source: design ? 'Website designer' : 'Website', done: html => { document.getElementById('modal-body').innerHTML = html; } });
  };

  /* Product detail modal */
  window.openProduct = function (id) {
    const m = JPF.MODELS.find(x => x.id === id); if (!m) return;
    Shedify.count('kit', { kit: m.name });
    const st = JPF.STYLES[m.style];
    const days = 'One weekend (2 people)';
    const win = JPF.measure(m).windows;
    openModal(`<div class="pm">
      <div class="art">${window.JPF3D && JPF3D.supported ? `<div class="viewer-wrap" id="pm-viewer"></div><div class="drag-hint"><span data-icon="rotate" data-size="15"></span>Drag to turn · scroll to zoom</div>` : JPF.drawShed(Object.assign({}, m, { scene: 'none' }))}</div>
      <div class="info">
        <div style="display:flex;gap:.4rem;flex-wrap:wrap;margin-bottom:.6rem">${m.tags.map(t => `<span class="tag ${t.includes('Father') ? 'gold' : t === 'New' ? 'coral' : ''}">${t}</span>`).join('')}<span class="tag outline">${st.name}</span></div>
        <h2 style="font-size:2rem;margin-bottom:.3rem">${m.name}</h2>
        <p class="muted">${m.blurb}</p>
        <table class="spec-table">
          <tr><td>Size</td><td><b>${m.width}′ × ${m.depth}′</b> (${m.sqft} sq ft)</td></tr>
          <tr><td>Door</td><td>${JPF.DOOR_NAMES[m.door]}, solid. Add door glass in the designer.</td></tr>
          <tr><td>Windows</td><td>${win || 'None included. Add them in the designer.'}</td></tr>
          <tr><td>Colours</td><td>${JPF.colorName('walls', m.wall)} walls, ${JPF.colorName('trim', m.trim)} trim, ${JPF.colorName('roof', m.roof)}</td></tr>
          <tr><td>Build time</td><td>${days}</td></tr>
          <tr><td>Fits on</td><td>One standard flatbed trailer</td></tr>
        </table>
        <b style="color:var(--navy)">What's in the kit</b>
        <ul class="kit-list"><li>Pre-cut, numbered framing</li><li>Floor system &amp; treated skids</li><li>Siding panels</li><li>Roof trusses &amp; sheathing</li><li>Shingles or metal roofing</li><li>Doors, hinges &amp; hardware</li><li>Windows, if you add them</li><li>Picture-by-picture build guide</li></ul>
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
  const telNum = () => { let n = String(Shedify.contact().phone || '').replace(/\D/g, ''); if (n.length === 10) n = '1' + n; return n ? '+' + n : ''; };
  const fillContact = () => {
    const c = Shedify.contact(), wa = `https://wa.me/${bizWA()}?text=${encodeURIComponent('Hi Shedify! I have a question about a shed.')}`;
    const set = (id, text, href) => { const el = document.getElementById(id); if (el) { if (text != null) el.textContent = text; if (href) el.href = href; } };
    set('ft-wa', null, wa);
    set('ft-phone', c.phone || '', c.phone ? 'tel:' + telNum() : '#');
    set('ft-email', c.email || '', c.email ? 'mailto:' + c.email : '#');
    set('ft-area', c.area || '');
    document.querySelectorAll('[data-contact]').forEach(el => { const k = el.dataset.contact; if (k === 'wa') el.href = wa; else if (k === 'phone-href') el.href = 'tel:' + telNum(); else if (k === 'phone-text') el.textContent = c.phone || ''; else if (c[k]) { el.textContent = c[k]; if (k === 'email') el.href = 'mailto:' + c.email; if (k === 'phone') el.href = 'tel:' + telNum(); } });
  };
  { const f = document.getElementById('page-quote-slot'); if (f) { const card = f.closest('.quote-card'); f.outerHTML = quoteFields(null, {}, 'page-quote'); bindQuote(document.getElementById('page-quote'), { d: null, source: 'Winnipeg page', done: html => { card.innerHTML = html; card.scrollIntoView({ block: 'start' }); } }); } }
  fillContact(); Shedify.ready.then(fillContact);
  if (Shedify.countChange) toast(Shedify.countChange === 'off' ? 'Done. Visits from this browser are no longer counted.' : 'Visits from this browser are counted again.');
  // newsletter forms
  document.querySelectorAll('[data-newsletter]').forEach(fm => fm.addEventListener('submit', e => {
    e.preventDefault(); const email = fm.querySelector('input[type=email]').value;
    Shedify.subscribe(email, 'Website footer').then(() => { Shedify.count('news'); fm.reset(); toast('You\'re in! First tips email arrives the first Tuesday of the month.'); }).catch(() => toast('Sorry, that didn\'t go through. Please try again in a minute.'));
  }));
})();
