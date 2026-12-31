/* Shedify CRM (crm.shedifykits.com). Data is loaded from and saved to the server by Store. */
(function () {
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = JPF.money;
  const D = iso => new Date(iso);
  const fmt = iso => D(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric' });
  const fmtY = iso => D(iso).toLocaleDateString('en-CA', { month: 'short', day: 'numeric', year: 'numeric' });
  const rel = iso => { const m = (Date.now() - D(iso)) / 6e4; if (m < 0) { const d = Math.round(-m / 1440); return d <= 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`; } if (m < 60) return `${Math.max(1, Math.round(m))} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`; const d = Math.round(m / 1440); return d === 1 ? 'yesterday' : `${d} days ago`; };
  const pill = s => `<span class="pill-s s-${esc(s)}">${esc(s[0].toUpperCase() + s.slice(1))}</span>`;
  const S = () => Store.load();
  const STAGES = Store.STAGES;
  const thumb = d => d ? JPF.drawShed(Object.assign({ scene: 'none' }, d)) : '';
  const now = () => new Date().toISOString();

  /* ---------- login ---------- */
  const SITE = () => String((S() && S().settings.siteUrl) || (window.SHEDIFY_CRM || {}).SITE_URL || 'https://shedifykits.com').replace(/\/$/, '');
  let ME = null;
  const showForm = id => { ['#login-wait', '#login-form', '#setup-form'].forEach(x => { $(x).style.display = x === id ? '' : 'none'; }); const f = $(id).querySelector('input'); if (f) f.focus(); };
  async function openApp(opts) {
    $('#login-wait').innerHTML = '<p class="muted">Loading your data…</p>'; showForm('#login-wait');
    const r = await Store.init(opts);
    $('#login').style.display = 'none'; $('#app').style.display = 'grid';
    $('#avatar').textContent = (ME.name || ME.username).split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase(); $('#avatar').title = ME.name || ME.username;
    document.querySelectorAll('.site-link').forEach(a => { a.href = SITE(); });
    route();
    if (r.newLeads > 0) toast(`${r.newLeads} new quote request${r.newLeads > 1 ? 's' : ''} from the website`);
    setInterval(async () => { if (document.hidden) return; try { const n = await Store.check(); if (n) { rerender(); if (n > 0) toast(`${n} new quote request${n > 1 ? 's' : ''} from the website`); } } catch (e) {} }, 45000);
  }
  async function authCall(form, body) {
    const err = form.querySelector('.auth-err'), btn = form.querySelector('button'); err.textContent = ''; btn.disabled = true;
    try { const j = await Store.api('auth.php', { method: 'POST', body }); ME = j.user; return true; }
    catch (e) { err.textContent = e.message; return false; }
    finally { btn.disabled = false; }
  }
  $('#login-form').addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (await authCall(e.target, { action: 'login', username: f.username, password: f.password })) openApp().catch(fatal); });
  $('#setup-form').addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); if (await authCall(e.target, { action: 'setup', name: f.name, username: f.username, password: f.password })) openApp({ sample: !!f.sample }).catch(fatal); });
  $('#logout').addEventListener('click', async e => { e.preventDefault(); await Store.flush(); try { await Store.api('auth.php', { method: 'POST', body: { action: 'logout' } }); } catch (er) {} location.reload(); });
  function fatal(e) { console.error(e); $('#login').style.display = ''; $('#app').style.display = 'none'; $('#login-wait').innerHTML = `<h1 style="font-size:1.6rem">Can't reach the CRM server</h1><p class="muted">${esc(e.message || e)}</p><button class="btn btn-navy" onclick="location.reload()">Try again</button>`; showForm('#login-wait'); }
  Store.on('status', st => { const el = $('#save-state'); if (!el) return; el.className = 'save-state ' + st; el.textContent = { saving: 'Saving…', saved: 'All changes saved', offline: 'Not saved yet: retrying…', 'signed-out': 'Signed out' }[st] || ''; });
  Store.on('replaced', msg => { if (msg === 'signed-out') { toast('You were signed out. Please sign in again.'); setTimeout(() => location.reload(), 1500); return; } rerender(); toast(msg); });
  fetch('version.json', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(v => { if (v) document.querySelectorAll('.ver').forEach(el => { el.textContent = 'v' + v.version; }); }).catch(() => {});

  /* ---------- drawer & toast ---------- */
  function drawer(title, sub, body) {
    $('#drawer').innerHTML = `<div class="dh"><div><h2>${title}</h2>${sub ? `<div class="muted" style="font-size:.85rem">${sub}</div>` : ''}</div><button class="x" data-act="close-drawer">×</button></div><div class="db">${body}</div>`;
    $('#drawer').classList.add('open'); $('#drawer-bg').classList.add('open');
  }
  function closeDrawer() { $('#drawer').classList.remove('open'); $('#drawer-bg').classList.remove('open'); }
  window.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 3000); };

  /* ---------- nav ---------- */
  const NAV = [
    ['Overview'],
    ['dashboard', 'grid', 'Dashboard'],
    ['visitors', 'eye', 'Website visitors'],
    ['Sales'],
    ['leads', 'target', 'Leads', () => S().leads.filter(l => l.status === 'new').length],
    ['quotes', 'file', 'Quotes & orders', () => S().quotes.filter(q => q.status === 'draft').length],
    ['customers', 'users', 'Customers & projects', () => S().customers.filter(c => c.stage < 6).length],
    ['Operations'],
    ['production', 'box', 'Production & materials', () => S().inventory.filter(i => i.onHand < i.reorderAt).length || ''],
    ['materials', 'ruler', 'Materials & costing'],
    ['deliveries', 'truck', 'Deliveries', () => S().deliveries.filter(d => d.status !== 'delivered').length],
    ['handymen', 'tool', 'Assembly builders'],
    ['Marketing'],
    ['newsletter', 'mail', 'Tips & tricks emails'],
    ['catalog', 'tag', 'Catalog models'],
    ['reports', 'chart', 'Reports'],
    ['Business'],
    ['settings', 'gear', 'Settings']
  ];
  function renderNav(cur) {
    $('#nav').innerHTML = NAV.map(n => n.length === 1 ? `<div class="grp">${n[0]}</div>` : `<a href="#${n[0]}" class="${cur === n[0] ? 'on' : ''}"><span>${ICON(n[1], 18)}</span>${n[2]}${n[3] && n[3]() ? `<span class="n">${n[3]()}</span>` : ''}</a>`).join('');
  }
  function route() {
    const r = (location.hash || '#dashboard').slice(1).split('/')[0];
    renderNav(r);
    const fn = VIEWS[r] || VIEWS.dashboard;
    $('#view').innerHTML = fn();
    if (AFTER[r]) AFTER[r]();
    $('#sidebar').classList.remove('open'); closeDrawer();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  const rerender = () => { const y = window.scrollY; const r = (location.hash || '#dashboard').slice(1); renderNav(r); $('#view').innerHTML = (VIEWS[r] || VIEWS.dashboard)(); if (AFTER[r]) AFTER[r](); window.scrollTo(0, y); };

  /* ---------- helpers ---------- */
  const bom = d => JPF.quote(d).items.map(i => [i.name, i.unit, i.qty]);
  const lq = l => l.design ? JPF.quote(Object.assign({ km: l.km || 0 }, l.design)).total : (l.value || 0);
  const leadById = id => S().leads.find(l => l.id === id);
  const custById = id => S().customers.find(c => c.id === id);
  /* open the customer's WhatsApp or email with a message ready to send */
  const waLink = (phone, text) => { let n = String(phone || '').replace(/\D/g, ''); if (n.length === 10) n = '1' + n; return n.length >= 11 ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : ''; };
  const mailLink = (email, subject, text) => email ? `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : '';
  function sendVia(via, who, subject, text) {
    const url = via === 'wa' ? waLink(who.whatsapp || who.phone, text) : via === 'email' ? mailLink(who.email, subject, text) : '';
    if (via !== 'log' && !url) { toast(via === 'wa' ? `No mobile number on file for ${who.name}.` : `No email on file for ${who.name}.`); return false; }
    if (url) window.open(url, '_blank');
    return true;
  }
  function addUpdate(c, stage, text, photo, via) {
    c.updates.push({ at: now(), stage, text, photo: !!photo, via: via || 'logged' });
    if (stage > c.stage) c.stage = stage;
    Store.save(); Store.log(`Progress update ${via === 'wa' ? 'sent on WhatsApp' : via === 'email' ? 'emailed' : 'logged'} for ${c.name}: ${STAGES[stage]}`);
  }
  const TEMPLATES = [
    'Deposit received. Thank you for choosing Shedify! Your shed is booked into the shop schedule.',
    'Good news: your lumber, siding and hardware are ordered. We\'ll start cutting as soon as it lands.',
    'Your kit is on the saw! Every piece is being cut and numbered to match your build guide.',
    'Your kit is bundled, wrapped and ready to roll. We\'ll call to book delivery.',
    'Delivery is booked. Please make sure the trailer can back up close to your pad.',
    'Delivered and unloaded! Your build guide is taped to the top of the bundle. Call Pete Fehr any time with questions.',
    'Congratulations on finishing your shed! Send us a photo of the build crew and we\'ll feature you.'
  ];

  /* ================= VIEWS ================= */
  const VIEWS = {}, AFTER = {};

  VIEWS.dashboard = () => {
    const s = S();
    const open = s.leads.filter(l => ['new', 'contacted', 'quoted'].includes(l.status));
    const pipeline = open.reduce((a, l) => a + lq(l), 0);
    const inProd = s.customers.filter(c => c.stage >= 0 && c.stage <= 3);
    const soon = s.deliveries.filter(d => d.status !== 'delivered' && D(d.date) - Date.now() < 14 * 864e5);
    const subs = s.subscribers.filter(x => x.status === 'active').length;
    const low = s.inventory.filter(i => i.onHand < i.reorderAt);
    const nextIssue = s.issues.find(i => i.status === 'scheduled');
    const todo = [
      ...s.leads.filter(l => l.status === 'new').map(l => [`Call <b>${esc(l.name)}</b> about ${esc(l.interest)}`, `#leads`, rel(l.created)]),
      ...s.quotes.filter(q => q.status === 'draft').map(q => [`Finish &amp; send quote <b>${q.id}</b> to ${esc(q.name)}`, '#quotes', 'draft']),
      ...s.deliveries.filter(d => d.status !== 'delivered' && !d.checklist.called).map(d => [`Confirm delivery with <b>${esc(d.name)}</b> (${fmt(d.date)})`, '#deliveries', rel(d.date)]),
      ...low.map(i => [`Reorder <b>${esc(i.name)}</b> (${i.onHand} left)`, '#production', 'low stock']),
      ...(nextIssue ? [[`Review the ${esc(nextIssue.title)} email before it sends`, '#newsletter', fmt(nextIssue.sendDate + 'T12:00:00')]] : [])
    ];
    const srcCount = {}; s.leads.forEach(l => srcCount[l.source] = (srcCount[l.source] || 0) + 1);
    const maxSrc = Math.max(...Object.values(srcCount));
    return `<div class="view-head"><div><h1>Good ${new Date().getHours() < 12 ? 'morning' : 'afternoon'}, Pete</h1><p>Here's what's happening across Shedify today.</p></div><div class="acts"><a class="btn btn-ghost btn-sm" href="#leads" data-act="new-lead">+ Add lead</a><a class="btn btn-coral btn-sm" href="#customers">Send a progress update</a></div></div>
    <div class="kpis">
      <div class="kpi"><div class="l">New leads</div><div class="v">${s.leads.filter(l => l.status === 'new').length}</div><div class="d">${s.leads.filter(l => Date.now() - D(l.created) < 7 * 864e5).length} this week</div></div>
      <div class="kpi"><div class="l">Open pipeline</div><div class="v">${money(pipeline)}</div><div class="d">${open.length} open leads</div></div>
      <div class="kpi"><div class="l">Quotes out</div><div class="v">${s.quotes.filter(q => q.status === 'sent').length}</div><div class="d">${s.quotes.filter(q => q.status === 'draft').length} drafts to finish</div></div>
      <div class="kpi"><div class="l">In production</div><div class="v">${inProd.length}</div><div class="d">kits in the shop</div></div>
      <div class="kpi"><div class="l">Deliveries (14 days)</div><div class="v">${soon.length}</div><div class="d ${soon.some(d => !d.checklist.called) ? 'warn' : ''}">${soon.filter(d => !d.checklist.called).length} to confirm</div></div>
      <div class="kpi"><div class="l">Tips subscribers</div><div class="v">${subs}</div><div class="d">next send ${nextIssue ? fmt(nextIssue.sendDate + 'T12:00:00') : '—'}</div></div>
    </div>
    <div class="cols">
      <div>
        <div class="panel2"><h3>Today's to-do <span class="muted" style="font-size:.8rem;font-weight:500">${todo.length} items, built automatically</span></h3>
          ${todo.map(t => `<a href="${t[1]}" style="display:flex;gap:.8rem;align-items:center;padding:.65rem 0;border-bottom:1px solid #f0ebe0;text-decoration:none;font-size:.92rem"><span style="width:18px;height:18px;border:2px solid var(--line);border-radius:5px;flex:none"></span><span style="flex:1">${t[0]}</span><span class="src">${t[2]}</span></a>`).join('')}
        </div>
        <div class="panel2"><h3>Projects in progress <a href="#customers">All customers →</a></h3>
          ${s.customers.filter(c => c.stage < 6).map(c => `<a href="#customers/${c.id}" class="list-item" style="text-decoration:none"><div class="thumb">${thumb(c.design)}</div><div style="flex:1;min-width:0"><b>${esc(c.name)}</b><small>${esc(c.model)}</small><div class="bar"><i style="width:${(c.stage + 1) / 7 * 100}%"></i></div></div><span class="src" style="white-space:nowrap">${STAGES[c.stage]}</span></a>`).join('')}
        </div>
      </div>
      <div>
        <div class="panel2"><h3>Upcoming deliveries <a href="#deliveries">Calendar →</a></h3>
          ${s.deliveries.filter(d => d.status !== 'delivered').map(d => `<div style="display:flex;gap:.8rem;padding:.6rem 0;border-bottom:1px solid #f0ebe0"><div style="width:48px;text-align:center;background:var(--sand);border-radius:10px;padding:.3rem;flex:none"><div style="font-size:.7rem;color:var(--coral);font-weight:700">${D(d.date).toLocaleDateString('en-CA', { month: 'short' }).toUpperCase()}</div><div style="font-weight:800;color:var(--navy);font-size:1.2rem">${D(d.date).getDate()}</div></div><div style="font-size:.88rem"><b style="color:var(--navy)">${esc(d.name)}</b><br><span class="muted">${esc(d.town)} · ${d.km} km · ${esc(d.trailer)}</span><br>${pill(d.status)}</div></div>`).join('')}
        </div>
        <div class="panel2"><h3>Where leads come from <a href="#reports">Reports →</a></h3>
          <div class="chartbars">${Object.entries(srcCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="r" style="grid-template-columns:140px 1fr 30px"><span>${esc(k)}</span><div class="bar"><i style="width:${v / maxSrc * 100}%"></i></div><b>${v}</b></div>`).join('')}</div>
        </div>
        <div class="panel2"><h3>Recent activity</h3>
          ${s.activity.slice(0, 7).map(a => `<div style="font-size:.86rem;padding:.45rem 0;border-bottom:1px solid #f0ebe0">${esc(a.text)}<div class="src">${rel(a.at)}</div></div>`).join('')}
        </div>
      </div>
    </div>`;
  };

  /* ---------- LEADS ---------- */
  let leadFilter = { q: '', src: '' };
  VIEWS.leads = () => {
    const s = S();
    const cols = [['new', 'New'], ['contacted', 'Contacted'], ['quoted', 'Quoted'], ['won', 'Won'], ['lost', 'Lost']];
    const srcs = [...new Set(s.leads.map(l => l.source))];
    const list = s.leads.filter(l => (!leadFilter.src || l.source === leadFilter.src) && (!leadFilter.q || (l.name + l.interest + l.town).toLowerCase().includes(leadFilter.q.toLowerCase())));
    return `<div class="view-head"><div><h1>Leads</h1><p>Every enquiry from the website, the shed designer, Facebook Marketplace, Google, Kijiji and phone calls, in one place. Drag cards between columns.</p></div>
      <div class="acts"><input id="lq" placeholder="Search leads…" value="${esc(leadFilter.q)}" style="width:200px"><select id="lsrc" style="width:auto"><option value="">All sources</option>${srcs.map(x => `<option ${leadFilter.src === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><button class="btn btn-coral btn-sm" data-act="new-lead">+ Add lead</button></div></div>
      <div class="kanban">${cols.map(([k, n]) => { const items = list.filter(l => l.status === k); return `<div class="kcol" data-col="${k}"><h4>${n} <span>${items.length} · ${money(items.reduce((a, l) => a + lq(l), 0))}</span></h4>${items.map(l => `<div class="kcard" draggable="true" data-lead="${l.id}"><b>${esc(l.name)}</b><div class="m">${esc(l.interest)}</div><div class="m">${ICON('pin', 13)} ${esc(l.town)}</div><div class="f"><span class="src">${esc(l.source)}</span><span class="val">${money(lq(l))}</span></div><div class="src" style="margin-top:.3rem">${rel(l.created)}</div></div>`).join('')}</div>`; }).join('')}</div>`;
  };
  AFTER.leads = () => {
    $('#lq').addEventListener('input', e => { leadFilter.q = e.target.value; const p = e.target.selectionStart; rerender(); const n = $('#lq'); n.focus(); n.setSelectionRange(p, p); });
    $('#lsrc').addEventListener('change', e => { leadFilter.src = e.target.value; rerender(); });
    document.querySelectorAll('.kcard').forEach(c => {
      c.addEventListener('dragstart', e => { e.dataTransfer.setData('text/plain', c.dataset.lead); c.classList.add('dragging'); });
      c.addEventListener('dragend', () => c.classList.remove('dragging'));
    });
    document.querySelectorAll('.kcol').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('over'); });
      col.addEventListener('dragleave', () => col.classList.remove('over'));
      col.addEventListener('drop', e => { e.preventDefault(); const l = leadById(e.dataTransfer.getData('text/plain')); if (l) setLeadStatus(l, col.dataset.col); });
    });
    const id = (location.hash.split('/')[1]); if (id && leadById(id)) openLead(id);
  };
  function setLeadStatus(l, st) {
    l.status = st; l.notes.push({ at: now(), text: `Moved to ${st}.` }); Store.save(); Store.log(`Lead ${l.name} moved to ${st}`);
    if (st === 'won') convertLead(l, true);
    rerender(); toast(`${l.name} → ${st}`);
  }
  function openLead(id) {
    const l = leadById(id);
    drawer(esc(l.name), `${l.id} · ${esc(l.source)} · ${rel(l.created)}`, `
      ${l.design ? `<div class="art-box">${thumb(l.design)}</div>` : ''}
      <dl class="kv"><dt>Interested in</dt><dd>${esc(l.interest)}</dd><dt>Quote (auto)</dt><dd><b>${money(lq(l))}</b>${l.design ? ' <span class="src">from your materials list</span>' : ''}</dd><dt>Phone</dt><dd><a href="tel:${esc(l.phone)}">${esc(l.phone || '—')}</a>${l.whatsapp ? ` <span class="wa-tag">${ICON('phone', 12)} WhatsApp</span>` : ''}</dd><dt>Email</dt><dd>${l.email ? `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>` : '—'}</dd><dt>Town</dt><dd>${esc(l.town || '—')}${l.km ? ` · ${l.km} km` : ''}</dd>${l.postal ? `<dt>Postal code</dt><dd>${esc(l.postal)}</dd>` : ''}<dt>Status</dt><dd><select data-act="lead-status" data-id="${l.id}" style="width:auto;padding:.4rem .6rem">${['new', 'contacted', 'quoted', 'won', 'lost'].map(s => `<option ${s === l.status ? 'selected' : ''}>${s}</option>`).join('')}</select></dd></dl>
      <div class="btn-row">${l.whatsapp ? `<a class="btn btn-wa btn-sm" target="_blank" href="https://wa.me/${esc(l.whatsapp)}?text=${encodeURIComponent(`Hi ${l.name.split(' ')[0]}, thanks for sending your shed design! Your delivered price for the ${l.interest} is ${money(lq(l))} before tax. Want me to book it in?`)}">${ICON('phone', 15)} Reply on WhatsApp</a>` : ''}<a class="btn btn-navy btn-sm" href="tel:${esc(l.phone)}">${ICON('phone', 15)} Call</a><a class="btn btn-ghost btn-sm" href="mailto:${esc(l.email)}?subject=Your Shedify shed">${ICON('mail', 15)} Email</a><button class="btn btn-coral btn-sm" data-act="lead-quote" data-id="${l.id}">${ICON('file', 15)} Create quote</button><button class="btn btn-ghost btn-sm" data-act="lead-won" data-id="${l.id}">${ICON('check', 15)} Won: make customer</button></div>
      ${l.design ? quoteBreak(Object.assign({ km: l.km || 0 }, l.design)) : ''}
      <h3 style="margin-top:1.2rem">Notes &amp; history</h3>
      <ul class="notes">${l.notes.slice().reverse().map(n => `<li>${esc(n.text)}<small>${fmtY(n.at)}</small></li>`).join('') || '<li class="muted">No notes yet.</li>'}</ul>
      <textarea id="note-text" rows="2" placeholder="Add a note (call summary, site details, follow-up date)…"></textarea>
      <div class="btn-row"><button class="btn btn-navy btn-sm" data-act="lead-note" data-id="${l.id}">Save note</button></div>`);
  }
  function convertLead(l, silent) {
    if (S().customers.find(c => c.email === l.email)) { if (!silent) toast('Already a customer'); return; }
    const d = Object.assign({ style: 'gable', width: 8, depth: 10, wall: 'darkbrown', trim: 'natural', roof: 'black', door: 'double', sideWindows: 0 }, l.design || {});
    const total = lq(l) || JPF.quote(d).total;
    const c = { id: Store.nextId('C', 'customers'), name: l.name, email: l.email, phone: l.phone, town: l.town, km: l.km || 0, model: l.interest, design: d, total, deposit: Math.round(total * 0.3), paid: 0, stage: 0, tier: 'Kit + trailer delivery', since: now(), updates: [] };
    S().customers.unshift(c); l.status = 'won'; Store.save(); Store.log(`New customer: ${l.name}`);
    if (!silent) toast(`${l.name} is now a customer. Record the deposit to start production.`);
    return c;
  }

  /* Price breakdown for Pete: material takeoff, labour, markup, profit. */
  function quoteBreak(d, open) {
    const q = JPF.quote(d);
    return `<details class="qbreak" ${open ? '' : 'open'}><summary>How this price is worked out <span>${money(q.total)}</span></summary>
      <div class="qb-meas">${q.meas.floor} sq ft floor · ${q.meas.wall} sq ft walls · ${q.meas.roof} sq ft roof · ${q.meas.windows} windows</div>
      <table class="est-table">${q.items.map(i => `<tr><td>${esc(i.name)} <span class="src">${i.qty} ${esc(i.unit)} × $${(+i.cost).toFixed(2)}</span></td><td>${money(i.total)}</td></tr>`).join('')}
      ${q.lines.map(l => `<tr class="sub"><td>${esc(l.label)}</td><td>${l.amt ? money(l.amt) : 'Free'}</td></tr>`).join('')}
      <tr class="total"><td>Customer price (rounded)</td><td>${money(q.total)}</td></tr>
      <tr><td class="muted">Your cost (materials + labour)</td><td class="muted">${money(q.cost)}</td></tr>
      <tr><td class="muted">Profit</td><td class="muted">${money(q.profit)}</td></tr></table>
      <a class="src" href="#materials">Change material costs →</a></details>`;
  }

  /* ---------- MATERIALS & COSTING (v1.2: calm list, one-click editing, bulk price updates) ---------- */
  const matTest = { style: 'gable', width: 8, depth: 10, door: 'double', doorWindow: false, sideWindows: 0, frontWindows: false, shutters: false, roof: 'black', wall: 'darkbrown', trim: 'natural', tier: 'delivered', km: 0, ramp: false, loft: false, shelving: false, workbench: false, floorUpgrade: false, factoryPaint: false };
  const book = () => { const s = S(); if (!s.costing || !s.costing.materials) { s.costing = JSON.parse(JSON.stringify(JPF.COSTING_DEFAULT)); Store.save(); } return s.costing; };
  const MAT_GROUPS = [
    ['base', 'Floor & base', ['length', 'floor', 'floorUp']],
    ['walls', 'Walls & framing', ['perim', 'wall', 'paint']],
    ['roof', 'Roof', ['roof', 'roofShingle', 'roofMetal']],
    ['openings', 'Doors & windows', ['window', 'shutters', 'doorSingle', 'doorDouble', 'doorBarn', 'doorGarage', 'doorWindow']],
    ['extras', 'Add-ons', ['loft', 'ramp', 'shelving', 'workbench']],
    ['kit', 'Every kit', ['each']]
  ];
  const matGroup = m => (MAT_GROUPS.find(g => g[2].includes(m.basis)) || MAT_GROUPS[5])[0];
  const one = u => String(u || '').replace(/(ches|shes|sses|xes)$/, s => s.slice(0, -2)).replace(/([^s])s$/, '$1');
  const nice = n => (Math.round(n * 100) / 100).toString();
  const usage = m => {
    const B = JPF.BASES[m.basis] || { label: m.basis };
    const per = +m.per === 1 ? (m.basis === 'each' ? 'per shed' : 'per ' + B.label.replace(/^sq ft/, 'sq ft').replace(/^ft /, 'ft ')) : `for every ${nice(m.per)} ${B.label}`;
    const unit = +m.qty === 1 ? one(m.unit) : m.unit;
    return `${nice(m.qty)} ${esc(unit)} ${esc(per)}${m.style && m.style !== 'all' ? ` · ${esc((JPF.STYLES[m.style] || {}).name || m.style)} only` : ''}${+m.waste ? ` · +${nice(m.waste)}% waste` : ''}`;
  };
  let matCat = 'all', matQ = '', matSup = '';
  const testName = () => `${matTest.width}×${matTest.depth} ${(JPF.STYLES[matTest.style] || {}).name || ''}`;

  VIEWS.materials = () => {
    const b = book(), st = b.settings, T = matTest, q = JPF.quote(T, b), meas = q.meas;
    const opt = (o, sel) => o.map(([v, l]) => `<option value="${v}" ${String(v) === String(sel) ? 'selected' : ''}>${l}</option>`).join('');
    const sups = [...new Set(b.materials.map(m => m.supplier).filter(Boolean))].sort();
    const chip = (k, l) => `<button type="button" class="tgl ${T[k] ? 'on' : ''}" data-act="mt-toggle" data-id="${k}">${l}</button>`;
    const parts = [['Materials', q.materials, 'c1'], ['Shop labour', q.labour, 'c2'], ['Markup', q.markup, 'c3'], ['Delivery', q.delivery, 'c4'], ['Assembly', q.assembly, 'c5']].filter(p => p[1] > 0);
    const sum = parts.reduce((a, p) => a + p[1], 0) || 1;
    const rows = b.materials.map((m, i) => ({ m, i, n: JPF.matQty(m, meas, T.style), g: matGroup(m) }));
    const top = rows.filter(r => r.n).sort((a, c) => c.n * c.m.cost - a.n * a.m.cost).slice(0, 3);
    const group = ([k, label]) => {
      const rs = rows.filter(r => r.g === k); if (!rs.length) return '';
      const sub = rs.reduce((a, r) => a + r.n * r.m.cost, 0);
      return `<div class="mg" data-g="${k}"><header class="mg-h"><h4>${label}</h4><span>${rs.length} item${rs.length === 1 ? '' : 's'} · ${money(sub)} on the test shed</span></header>
        ${rs.map(({ m, i, n }) => `<div class="mr ${n ? '' : 'unused'}" data-i="${i}" data-s="${esc((m.name + ' ' + m.supplier).toLowerCase())}" data-sup="${esc(m.supplier)}">
          <button type="button" class="mr-main" data-act="mat-edit" data-id="${i}"><b>${esc(m.name)}</b><span class="mr-use">${usage(m)}</span></button>
          <span class="mr-sup">${m.supplier ? esc(m.supplier) : '<i>no supplier</i>'}</span>
          <label class="mr-price"><span>$</span><input type="number" inputmode="decimal" min="0" step="0.01" value="${(+m.cost).toFixed(2)}" data-price-i="${i}" aria-label="Price of ${esc(m.name)}"><small>/ ${esc(one(m.unit))}</small></label>
          <span class="mr-test">${n ? `<b>${money(n * m.cost)}</b><small>${n} ${esc(n === 1 ? one(m.unit) : m.unit)}</small>` : '<small>not on this shed</small>'}</span>
          <button type="button" class="mr-edit" tabindex="-1" data-act="mat-edit" data-id="${i}" aria-label="Edit ${esc(m.name)}">${ICON('pen', 16)}</button>
        </div>`).join('')}</div>`;
    };
    return `<div class="view-head"><div><h1>Materials &amp; costing</h1><p>What a shed costs you, and what the customer pays. Change a price here and every quote updates. <span class="placeholder-flag">sample costs: replace with your supplier prices</span></p></div><div class="acts"><button class="btn btn-ghost btn-sm" data-act="mat-bulk">Update prices by %</button><button class="btn btn-coral btn-sm" data-act="mat-add">+ Add material</button></div></div>

    <div class="pc panel2" id="mtest">
      <div class="pc-left">
        <div class="pc-art">${thumb(T)}</div>
        <div class="pc-ctl">
          <div class="pc-sel"><label>Style<select data-t="style">${opt(Object.entries(JPF.STYLES).map(([k, v]) => [k, v.name]), T.style)}</select></label>
          <label>Size<span class="pc-size"><select data-t="width">${opt(JPF.SIZES.widths.map(w => [w, w + '′']), T.width)}</select>×<select data-t="depth">${opt(JPF.SIZES.depths.map(w => [w, w + '′']), T.depth)}</select></span></label>
          <label>Door<select data-t="door">${opt(JPF.DOORS.map(k => [k, JPF.DOOR_NAMES[k].split(' (')[0]]), T.door)}</select></label>
          <label>Windows<select data-t="sideWindows">${opt([0, 1, 2, 3].map(n => [n, n]), T.sideWindows)}</select></label>
          <label>Roof<select data-t="roof">${opt(JPF.COLORS.roof.map(r => [r.id, r.name]), T.roof)}</select></label>
          <label>Service<select data-t="tier">${opt([['kit', 'Pick up'], ['delivered', 'Delivered'], ['assembled', 'Delivered + assembly']], T.tier)}</select></label></div>
          <div class="tgls">${chip('doorWindow', 'Door window')}${chip('shutters', 'Shutters')}${chip('ramp', 'Ramp')}${chip('loft', 'Loft')}${chip('shelving', 'Shelving')}${chip('workbench', 'Workbench')}${chip('floorUpgrade', 'T&amp;G floor')}${chip('factoryPaint', 'Paint')}</div>
        </div>
      </div>
      <div class="pc-right">
        <span class="pc-k">Price check · ${esc(testName())}</span>
        <div class="pc-total">${money(q.total)}</div>
        <div class="pc-profit">You keep <b>${money(q.profit)}</b> profit</div>
        <div class="pc-bar">${parts.map(p => `<i class="${p[2]}" style="width:${(p[1] / sum * 100).toFixed(1)}%"></i>`).join('')}</div>
        <ul class="pc-legend">${parts.map(p => `<li><i class="${p[2]}"></i>${p[0]}${p[0] === 'Shop labour' ? ` <small>${q.hours} h</small>` : p[0] === 'Markup' ? ` <small>${st.markup}%</small>` : ''}<b>${money(p[1])}</b></li>`).join('')}</ul>
        ${top.length ? `<p class="pc-top">Biggest costs: ${top.map(r => `${esc(r.m.name)} <b>${money(r.n * r.m.cost)}</b>`).join(' · ')}</p>` : ''}
        <p class="pc-meas">${meas.floor} sq ft floor · ${meas.wall} sq ft walls · ${meas.roof} sq ft roof</p>
      </div>
    </div>

    <div class="mat-wrap">
      <div class="panel2 mat-list">
        <div class="mat-tools">
          <div class="mat-search">${ICON('search', 16)}<input id="mat-q" type="search" placeholder="Find a material or supplier" value="${esc(matQ)}"></div>
          <select id="mat-sup"><option value="">All suppliers</option>${sups.map(s => `<option ${s === matSup ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
        </div>
        <div class="mat-cats">${[['all', 'All']].concat(MAT_GROUPS.map(g => [g[0], g[1]])).map(([k, l]) => `<button type="button" class="${matCat === k ? 'on' : ''}" data-act="mat-cat" data-id="${k}">${l}</button>`).join('')}</div>
        <div class="mat-hint">${ICON('bulb', 16)} Type a new price straight into the price box. Click a material's name to change anything else about it.</div>
        <div id="mat-groups">${MAT_GROUPS.map(group).join('')}</div>
        <p class="mat-empty" hidden>No materials match. <button class="linkbtn" data-act="mat-clear">Show all</button></p>
      </div>

      <aside class="panel2 mat-rules" id="costset"><h3>Your rates</h3>
        <div class="rule"><span>Shop labour</span><div class="rin">$<input type="number" min="0" step="1" data-f="labourRate" value="${st.labourRate}">/ hour</div></div>
        <div class="rule"><span>Shop time per kit</span><div class="rin"><input type="number" min="0" step="0.5" data-f="hoursBase" value="${st.hoursBase}">h +<input type="number" min="0" step="0.01" data-f="hoursPerSqft" value="${st.hoursPerSqft}">h / sq ft</div></div>
        <div class="rule"><span>Markup</span><div class="rin"><input type="number" min="0" step="1" data-f="markup" value="${st.markup}">% on materials + labour</div></div>
        <div class="rule"><span>Delivery</span><div class="rin">Free for <input type="number" min="0" step="1" data-f="freeKm" value="${st.freeKm}">km, then $<input type="number" min="0" step="0.1" data-f="perKm" value="${st.perKm}">/ km</div></div>
        <div class="rule"><span>Professional assembly</span><div class="rin">$<input type="number" min="0" step="10" data-f="assemblyFlat" value="${st.assemblyFlat}">+ $<input type="number" min="0" step="0.5" data-f="assemblyPerSqft" value="${st.assemblyPerSqft}">/ sq ft</div></div>
        <div class="rule"><span>Round prices up to</span><div class="rin">nearest $<input type="number" min="1" step="1" data-f="round" value="${st.round}"></div></div>
        <p class="note">These apply to every quote. The delivery distance is entered on each quote.</p>
        <button class="linkbtn muted" data-act="mat-reset">Reset everything to the sample list</button>
      </aside>
    </div>`;
  };
  AFTER.materials = () => matFilter();
  function matFilter() {
    const q = matQ.trim().toLowerCase(); let shown = 0;
    document.querySelectorAll('#mat-groups .mg').forEach(g => {
      let n = 0;
      g.querySelectorAll('.mr').forEach(r => { const ok = (matCat === 'all' || g.dataset.g === matCat) && (!q || r.dataset.s.includes(q)) && (!matSup || r.dataset.sup === matSup); r.hidden = !ok; if (ok) n++; });
      g.hidden = !n; shown += n;
    });
    const e = document.querySelector('.mat-empty'); if (e) e.hidden = !!shown;
  }
  function matEditor(i, isNew) {
    const b = book(), m = b.materials[i]; if (!m) return;
    const bases = Object.entries(JPF.BASES).map(([k, v]) => `<option value="${k}" ${k === m.basis ? 'selected' : ''}>${k === 'each' ? 'shed (every kit)' : v.label}</option>`).join('');
    const styles = [['all', 'Every style'], ...Object.entries(JPF.STYLES).map(([k, v]) => [k, v.name + ' only'])].map(([k, l]) => `<option value="${k}" ${k === (m.style || 'all') ? 'selected' : ''}>${l}</option>`).join('');
    const sups = [...new Set(b.materials.map(x => x.supplier).filter(Boolean))].sort();
    drawer(isNew ? 'New material' : esc(m.name), isNew ? 'Fill in what you can. You can change it any time.' : 'Changes apply to every new quote', `<form id="mat-form" class="me" data-i="${i}" data-new="${isNew ? 1 : ''}">
      <label class="me-f">What is it?<input name="name" required value="${esc(isNew ? '' : m.name)}" placeholder="e.g. 2×4×8 SPF stud"></label>
      <div class="me-row"><label class="me-f">Price<span class="me-money">$<input name="cost" type="number" inputmode="decimal" min="0" step="0.01" value="${(+m.cost).toFixed(2)}"></span></label>
      <label class="me-f">Sold by the<input name="unit" value="${esc(m.unit)}" placeholder="pcs, sheets, bundles…"></label></div>
      <label class="me-f">Where you buy it<input name="supplier" list="sup-list" value="${esc(m.supplier)}" placeholder="e.g. Lumber yard"><datalist id="sup-list">${sups.map(s => `<option value="${esc(s)}">`).join('')}</datalist></label>
      <fieldset class="me-use"><legend>How much does a shed use?</legend>
        <div class="me-sentence"><input name="qty" type="number" min="0" step="any" value="${nice(m.qty)}"><span class="me-u">${esc(m.unit)}</span><span>for every</span><input name="per" type="number" min="0" step="any" value="${nice(m.per)}"><select name="basis">${bases}</select></div>
        <p class="me-say" id="me-say"></p>
        <label class="me-f">Used on<select name="style">${styles}</select></label>
        <div class="me-f">Extra for waste and offcuts<div class="seg" id="me-waste">${[0, 5, 8, 10, 15].map(w => `<button type="button" data-w="${w}" class="${+m.waste === w ? 'on' : ''}">${w}%</button>`).join('')}<span class="seg-c"><input name="waste" type="number" min="0" step="1" value="${nice(m.waste)}">%</span></div></div>
      </fieldset>
      <div class="me-prev" id="me-prev"></div>
      <div class="me-acts"><button class="btn btn-coral">${isNew ? 'Add material' : 'Save changes'}</button><button type="button" class="btn btn-ghost" data-act="${isNew ? 'mat-cancel-new' : 'close-drawer'}" data-id="${i}">Cancel</button>${isNew ? '' : `<button type="button" class="linkbtn danger" data-act="mat-del" data-id="${i}">Remove material</button>`}</div>
    </form>`);
    const f = $('#mat-form');
    const read = () => { const v = Object.fromEntries(new FormData(f)); return Object.assign({}, m, { name: v.name.trim() || 'New material', unit: v.unit.trim() || 'pcs', supplier: v.supplier.trim(), cost: Math.max(0, +v.cost || 0), qty: Math.max(0, +v.qty || 0), per: Math.max(0, +v.per || 0) || 1, basis: v.basis, style: v.style, waste: Math.max(0, +v.waste || 0) }); };
    const upd = () => {
      const x = read(), n = JPF.matQty(x, JPF.measure(matTest), matTest.style);
      f.querySelector('.me-u').textContent = x.unit;
      $('#me-say').textContent = `Reads as: ${usage(x).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')}`;
      f.querySelectorAll('#me-waste button').forEach(bt => bt.classList.toggle('on', +bt.dataset.w === x.waste));
      $('#me-prev').innerHTML = n ? `On the test shed (${esc(testName())}): <b>${n} ${esc(n === 1 ? one(x.unit) : x.unit)}</b> × ${money(x.cost)} = <b>${money(n * x.cost)}</b>` : `Not used on the test shed (${esc(testName())}).`;
    };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
    f.querySelector('#me-waste').addEventListener('click', e => { const w = e.target.dataset.w; if (w == null) return; f.waste.value = w; upd(); });
    f.addEventListener('submit', e => { e.preventDefault(); b.materials[i] = read(); Store.save(); closeDrawer(); rerender(); toast(isNew ? 'Material added' : 'Saved. Quotes now use the new numbers.'); });
    upd(); setTimeout(() => (isNew ? f.name : f.cost).focus(), 260);
  }
  function matBulk() {
    const b = book(); const sups = [...new Set(b.materials.map(x => x.supplier).filter(Boolean))].sort();
    drawer('Update prices by %', 'For when a supplier raises or lowers their prices', `<form id="bulk-form" class="me">
      <label class="me-f">Which materials?<select name="sup"><option value="">All materials (${b.materials.length})</option>${sups.map(s => `<option value="${esc(s)}">${esc(s)} (${b.materials.filter(m => m.supplier === s).length})</option>`).join('')}</select></label>
      <div class="me-f">Change prices by<div class="seg">${[-5, 3, 5, 10].map(p => `<button type="button" data-p="${p}">${p > 0 ? '+' : ''}${p}%</button>`).join('')}<span class="seg-c"><input name="pct" type="number" step="0.5" value="5">%</span></div></div>
      <div class="me-prev" id="bulk-prev"></div>
      <div class="me-acts"><button class="btn btn-coral">Apply</button><button type="button" class="btn btn-ghost" data-act="close-drawer">Cancel</button></div></form>`);
    const f = $('#bulk-form');
    const calc = () => { const pct = +f.pct.value || 0, sup = f.sup.value; const sel = b.materials.filter(m => !sup || m.supplier === sup); const after = { materials: b.materials.map(m => (!sup || m.supplier === sup) ? Object.assign({}, m, { cost: Math.round(m.cost * (1 + pct / 100) * 100) / 100 }) : m), settings: b.settings }; return { pct, sel, before: JPF.quote(matTest, b).total, after: JPF.quote(matTest, after).total, book: after }; };
    const upd = () => { const c = calc(); f.querySelectorAll('.seg button').forEach(bt => bt.classList.toggle('on', +bt.dataset.p === c.pct)); $('#bulk-prev').innerHTML = `${c.sel.length} material${c.sel.length === 1 ? '' : 's'} will change by <b>${c.pct > 0 ? '+' : ''}${c.pct}%</b>.<br>Test shed (${esc(testName())}): ${money(c.before)} → <b>${money(c.after)}</b>`; };
    f.addEventListener('input', upd); f.addEventListener('change', upd);
    f.querySelector('.seg').addEventListener('click', e => { if (e.target.dataset.p == null) return; f.pct.value = e.target.dataset.p; upd(); });
    f.addEventListener('submit', e => { e.preventDefault(); const c = calc(); if (!c.pct) { closeDrawer(); return; } b.materials = c.book.materials; Store.save(); Store.log(`Material prices changed by ${c.pct}%${f.sup.value ? ' for ' + f.sup.value : ''}`); closeDrawer(); rerender(); toast(`${c.sel.length} prices updated`); });
    upd();
  }

  /* ---------- QUOTES ---------- */
  VIEWS.quotes = () => {
    const s = S();
    return `<div class="view-head"><div><h1>Quotes &amp; orders</h1><p>Build a quote from any design, send it, and turn accepted quotes into orders with a 30% deposit.</p></div><div class="acts"><button class="btn btn-coral btn-sm" data-act="new-quote">+ New quote</button></div></div>
    <div class="panel2 tw"><table class="t"><thead><tr><th>Quote</th><th>Customer</th><th>Shed</th><th>Total</th><th>Deposit</th><th>Status</th><th>Created</th><th>Expires</th></tr></thead><tbody>
    ${s.quotes.map(q => { const p = JPF.quote(q.design); return `<tr class="click" data-act="open-quote" data-id="${q.id}"><td><b>${q.id}</b></td><td>${esc(q.name)}</td><td>${esc(q.model)}</td><td><b>${money(p.total)}</b></td><td>${money(p.total * .3)}</td><td>${pill(q.status)}</td><td>${fmt(q.created)}</td><td>${q.expires ? fmt(q.expires) : '—'}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="cols3">
      <div class="panel2"><h3>Quote win rate</h3><div class="kpi" style="border:0;padding:0"><div class="v">${Math.round(s.quotes.filter(q => q.status === 'accepted').length / Math.max(1, s.quotes.filter(q => q.status !== 'draft').length) * 100)}%</div><div class="l">of sent quotes accepted</div></div></div>
      <div class="panel2"><h3>Deposits collected</h3><div class="kpi" style="border:0;padding:0"><div class="v">${money(s.customers.reduce((a, c) => a + c.paid, 0))}</div><div class="l">across ${s.customers.length} orders</div></div></div>
      <div class="panel2"><h3>Balance owing</h3><div class="kpi" style="border:0;padding:0"><div class="v">${money(s.customers.reduce((a, c) => a + c.total - c.paid, 0))}</div><div class="l">due on delivery days</div></div></div>
    </div>`;
  };
  function openQuote(id) {
    const q = S().quotes.find(x => x.id === id); const p = JPF.quote(q.design);
    drawer(`Quote ${q.id}`, `${esc(q.name)} · ${pill(q.status)}`, `<div class="art-box">${thumb(q.design)}</div>
      <h3>${esc(q.model)}</h3>
      <table class="est-table">${p.lines.map(l => `<tr><td>${esc(l.label)}</td><td>${l.amt ? money(l.amt) : 'Free'}</td></tr>`).join('')}<tr class="total"><td>Total (before tax)</td><td>${money(p.total)}</td></tr><tr><td class="muted">Deposit (30%)</td><td class="muted">${money(p.total * .3)}</td></tr></table>
      ${quoteBreak(q.design, true)}
      <div class="btn-row" style="margin-top:1.2rem">
        ${q.status === 'draft' ? `<button class="btn btn-wa btn-sm" data-act="quote-send" data-via="wa" data-id="${q.id}">Send on WhatsApp</button><button class="btn btn-coral btn-sm" data-act="quote-send" data-via="email" data-id="${q.id}">Send by email</button><button class="btn btn-ghost btn-sm" data-act="quote-send" data-via="log" data-id="${q.id}">Mark as sent</button>` : ''}
        ${q.status === 'sent' ? `<button class="btn btn-coral btn-sm" data-act="quote-accept" data-id="${q.id}">Mark accepted (deposit paid)</button><button class="btn btn-ghost btn-sm" data-act="quote-send" data-via="wa" data-id="${q.id}">Resend on WhatsApp</button><button class="btn btn-ghost btn-sm" data-act="quote-send" data-via="email" data-id="${q.id}">Resend by email</button>` : ''}
        <button class="btn btn-ghost btn-sm" data-act="quote-pdf">Download PDF</button>
        <a class="btn btn-ghost btn-sm" target="_blank" href="${SITE()}/design.html?${new URLSearchParams(Object.fromEntries(Object.entries(q.design).map(([k, v]) => [k, v === true ? 1 : v])))}">Open in designer</a>
      </div>
      <p class="note">In the live system the customer gets a link to view, e-sign and pay the deposit online (Stripe/Square), and the order flows into QuickBooks.</p>`);
  }
  function newQuoteForm(lead) {
    const m = lead && lead.design ? null : JPF.MODELS[1];
    drawer('New quote', lead ? `From lead ${lead.id}` : 'Start from a catalog model; fine-tune in the designer', `
      <form id="qform" class="form-grid">
        <div class="full"><label>Customer name</label><input name="name" required value="${esc(lead ? lead.name : '')}"></div>
        <div class="full"><label>Start from model</label><select name="model">${JPF.MODELS.map(x => `<option value="${x.id}" ${m && x.id === m.id ? 'selected' : ''}>${x.name} · ${x.width}×${x.depth} · ${money(JPF.quote(x).total)}</option>`).join('')}${lead && lead.design ? '<option value="lead" selected>Customer\'s own design</option>' : ''}</select></div>
        <div><label>Delivery km</label><input name="km" type="number" value="${lead ? lead.km || 30 : 30}"></div>
        <div><label>Build option</label><select name="tier"><option value="delivered">Delivered</option><option value="assembled">Delivered + assembly</option><option value="kit">Pick up</option></select></div>
        <div class="full"><button class="btn btn-coral btn-block">Create draft quote</button></div>
      </form>`);
    $('#qform').addEventListener('submit', e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
      const base = f.model === 'lead' ? lead.design : JPF.MODELS.find(x => x.id === f.model);
      const design = Object.assign({}, base, { km: +f.km, tier: f.tier, scene: undefined });
      const q = { id: Store.nextId('Q', 'quotes'), name: f.name, model: f.model === 'lead' ? lead.interest : `${base.name} ${base.width}×${base.depth}`, design, status: 'draft', created: now() };
      S().quotes.unshift(q); if (lead) { lead.status = 'quoted'; lead.notes.push({ at: now(), text: `Quote ${q.id} created.` }); }
      Store.save(); Store.log(`Quote ${q.id} drafted for ${f.name}`);
      if (location.hash !== '#quotes') { location.hash = '#quotes'; setTimeout(() => openQuote(q.id), 60); } else { rerender(); openQuote(q.id); }
    });
  }

  /* ---------- CUSTOMERS ---------- */
  let curCust = null;
  VIEWS.customers = () => {
    const s = S();
    const id = location.hash.split('/')[1]; if (id) curCust = id;
    const c = custById(curCust) || s.customers[0]; curCust = c && c.id;
    if (!c) return `<div class="view-head"><div><h1>Customers &amp; projects</h1></div></div><div class="panel2 empty-state"><h3>No customers yet</h3><p class="muted">A customer is added when you mark a lead as <b>Won</b> or a quote as <b>accepted</b>.</p><a class="btn btn-navy btn-sm" href="#leads">Go to leads →</a></div>`;
    const last = c.updates[c.updates.length - 1];
    const nextStage = Math.min(6, c.stage + 1);
    return `<div class="view-head"><div><h1>Customers &amp; projects</h1><p>Track every order from deposit to "we built it", and send customers progress updates with one click.</p></div></div>
    <div class="split">
      <div class="panel2" style="padding:.7rem">${s.customers.map(x => `<div class="list-item ${x.id === c.id ? 'on' : ''}" data-act="pick-cust" data-id="${x.id}"><div class="thumb">${thumb(x.design)}</div><div style="min-width:0;flex:1"><b>${esc(x.name)}</b><small>${esc(x.town)}</small><div class="bar"><i class="${x.stage === 6 ? 'gold' : ''}" style="width:${(x.stage + 1) / 7 * 100}%"></i></div><small>${STAGES[x.stage]}</small></div></div>`).join('')}</div>
      <div>
        <div class="panel2">
          <div style="display:flex;gap:1.2rem;align-items:flex-start;flex-wrap:wrap">
            <div style="width:200px;background:linear-gradient(180deg,#e3ecf2,#efe6d4);border-radius:14px;padding:.6rem">${thumb(c.design)}</div>
            <div style="flex:1;min-width:240px">
              <h2 style="font-size:1.5rem;margin:0">${esc(c.name)}</h2>
              <div class="muted" style="font-size:.9rem">${esc(c.model)}</div>
              <dl class="kv" style="margin-top:.8rem"><dt>Contact</dt><dd>${esc(c.phone)} · ${esc(c.email)}</dd><dt>Site</dt><dd>${esc(c.town)} · ${c.km} km</dd><dt>Option</dt><dd>${esc(c.tier)}</dd><dt>Order total</dt><dd><b>${money(c.total)}</b> · paid ${money(c.paid)} · <span class="${c.total - c.paid > 0 ? 'low' : ''}">owing ${money(c.total - c.paid)}</span></dd></dl>
            </div>
          </div>
          <div class="tracker">${STAGES.map((st, i) => `<div class="st ${i <= c.stage ? 'done' : ''} ${i === c.stage ? 'cur' : ''}">${st}</div>`).join('')}</div>
          <div class="btn-row">${c.stage < 6 ? `<button class="btn btn-navy btn-sm" data-act="advance" data-id="${c.id}">Move to "${STAGES[nextStage]}" →</button>` : ''}<button class="btn btn-ghost btn-sm" data-act="record-pay" data-id="${c.id}">Record payment</button><button class="btn btn-ghost btn-sm" data-act="cutlist" data-id="${c.id}">Cut list &amp; materials</button><button class="btn btn-ghost btn-sm" data-act="portal" data-id="${c.id}">Customer's view</button></div>
        </div>
        <div class="cols" style="grid-template-columns:1fr 1fr">
          <div class="panel2"><h3>Send a progress update</h3>
            <label>Stage</label><select id="u-stage">${STAGES.map((st, i) => `<option value="${i}" ${i === (c.stage < 6 && last && last.stage === c.stage ? nextStage : c.stage) ? 'selected' : ''}>${st}</option>`).join('')}</select>
            <label style="margin-top:.8rem">Message</label><textarea id="u-text" rows="5">${esc(TEMPLATES[c.stage < 6 && last && last.stage === c.stage ? nextStage : c.stage])}</textarea>
            <p class="src" style="margin:.5rem 0 0">Opens WhatsApp or your email with the message ready. Add a shop photo there if you like.</p>
            <div class="btn-row"><button class="btn btn-wa btn-sm" data-act="send-update" data-via="wa" data-id="${c.id}">Send on WhatsApp</button><button class="btn btn-navy btn-sm" data-act="send-update" data-via="email" data-id="${c.id}">Send by email</button><button class="btn btn-ghost btn-sm" data-act="send-update" data-via="log" data-id="${c.id}">Just log it</button></div>
          </div>
          <div class="panel2"><h3>Update history</h3>${c.updates.slice().reverse().map(u => `<div class="update"><div class="dot">${ICON(u.stage === 6 ? 'flag' : u.stage >= 4 ? 'truck' : 'hammer', 16)}</div><div><b style="color:var(--navy);font-size:.9rem">${STAGES[u.stage]}</b><div style="font-size:.88rem">${esc(u.text)}</div>${u.photo ? `<div class="ph">${ICON('camera', 15)} shop photo</div>` : ''}<div class="when">${fmtY(u.at)} · ${u.via === 'wa' ? 'sent on WhatsApp' : u.via === 'email' ? 'emailed' : u.via === 'logged' ? 'logged' : 'sent'}</div></div></div>`).join('') || '<p class="muted">No updates sent yet.</p>'}</div>
        </div>
      </div>
    </div>`;
  };
  AFTER.customers = () => { $('#u-stage') && $('#u-stage').addEventListener('change', e => { $('#u-text').value = TEMPLATES[+e.target.value]; }); };
  function portal(c) {
    drawer('Progress summary', 'A summary of ' + esc(c.name) + '\'s order you can screenshot and send them', `<div class="email"><div class="eh"><img src="assets/img/logo-white.png" alt="Shedify"><span>Your shed</span></div>
      <div class="hero-e"><h2>Hi ${esc(c.name.split(' ')[0])}, here's your shed!</h2><div class="muted">${esc(c.model)}</div></div>
      <div class="eb"><div style="background:linear-gradient(180deg,#e3ecf2,#efe6d4);border-radius:12px;padding:.6rem;margin-bottom:1rem">${thumb(c.design)}</div>
      <div class="tracker">${STAGES.map((st, i) => `<div class="st ${i <= c.stage ? 'done' : ''} ${i === c.stage ? 'cur' : ''}">${st}</div>`).join('')}</div>
      ${c.updates.slice().reverse().slice(0, 3).map(u => `<h4>${STAGES[u.stage]} · ${fmt(u.at)}</h4><p style="margin:0">${esc(u.text)}</p>`).join('')}
      <p style="margin-top:1rem"><b>Balance on delivery:</b> ${money(c.total - c.paid)}</p></div>
      <div class="ef">Questions? Call Pete Fehr at ${esc(S().settings.phone || '431-887-2755')} · Shedify</div></div>`);
  }

  /* ---------- PRODUCTION ---------- */
  VIEWS.production = () => {
    const s = S();
    const cols = [[0, 'Queued (deposit in)'], [1, 'Materials ordered'], [2, 'Cutting & labelling'], [3, 'Bundled, ready to ship']];
    const queued = s.customers.filter(c => c.stage <= 3);
    const need = {}; queued.forEach(() => s.inventory.forEach(i => need[i.sku] = (need[i.sku] || 0) + i.perShed));
    return `<div class="view-head"><div><h1>Production &amp; materials</h1><p>The shop board: every kit from deposit to bundled, plus the lumber and hardware it takes.</p></div><div class="acts"><button class="btn btn-ghost btn-sm" data-act="add-stock">+ Add stock item</button><button class="btn btn-ghost btn-sm" data-act="print-board">Print shop sheet</button></div></div>
    <div class="kanban" style="grid-template-columns:repeat(4,minmax(220px,1fr))">${cols.map(([st, n]) => { const items = s.customers.filter(c => c.stage === st); return `<div class="kcol"><h4>${n} <span>${items.length}</span></h4>${items.map(c => `<div class="kcard"><div style="background:#f3ede1;border-radius:8px;padding:2px;margin-bottom:.5rem;height:90px">${thumb(c.design)}</div><b>${esc(c.name)}</b><div class="m">${c.design.width}×${c.design.depth} ${JPF.STYLES[c.design.style].short} · ${JPF.colorName('walls', c.design.wall)}</div><div class="f"><button class="btn btn-ghost btn-sm" style="padding:.3rem .7rem" data-act="cutlist" data-id="${c.id}">Cut list</button>${st < 3 ? `<button class="btn btn-navy btn-sm" style="padding:.3rem .7rem" data-act="advance" data-id="${c.id}">Next →</button>` : `<button class="btn btn-coral btn-sm" style="padding:.3rem .7rem" data-act="sched-del" data-id="${c.id}">Book delivery</button>`}</div></div>`).join('') || '<div class="src" style="padding:.4rem">Nothing here</div>'}</div>`; }).join('')}</div>
    <div class="panel2 tw" style="margin-top:1.2rem"><h3>Materials on hand <span class="muted" style="font-size:.8rem;font-weight:500">"Needed" = rough average for the ${queued.length} kits in the queue</span></h3>
      <table class="t"><thead><tr><th>Item</th><th>SKU</th><th>On hand</th><th>Reorder at</th><th>Needed</th><th>Supplier</th><th></th></tr></thead><tbody>
      ${s.inventory.map(i => { const low = i.onHand < i.reorderAt, short = i.onHand < (need[i.sku] || 0); return `<tr><td><b>${esc(i.name)}</b></td><td class="src">${i.sku}</td><td class="${low || short ? 'low' : ''}">${i.onHand} ${i.unit}</td><td>${i.reorderAt}</td><td>${need[i.sku] || 0}</td><td class="src">${esc(i.supplier)}</td><td>${low || short ? `<button class="btn btn-coral btn-sm" style="padding:.3rem .8rem" data-act="reorder" data-sku="${i.sku}">Reorder</button>` : '<span class="pill-s s-active">OK</span>'}</td></tr>`; }).join('')}
      ${s.inventory.length ? '' : '<tr><td colspan="7" class="muted" style="text-align:center;padding:1.4rem">No stock items yet. Press <b>+ Add stock item</b> to track lumber and hardware you keep on hand.</td></tr>'}
      </tbody></table></div>`;
  };
  function miniForm(title, fields, onSave) {
    drawer(title, '', `<form id="mini-form" class="form-grid">${fields.map(([k, label, type, val]) => `<div class="${type === 'wide' ? 'full' : ''}"><label>${label}</label><input name="${k}" ${type === 'number' ? 'type="number" min="0" step="any"' : ''} value="${esc(val == null ? '' : val)}" ${k === fields[0][0] ? 'required' : ''}></div>`).join('')}<div class="full"><button class="btn btn-navy">Save</button></div></form>`);
    $('#mini-form').addEventListener('submit', e => { e.preventDefault(); onSave(Object.fromEntries(new FormData(e.target))); Store.save(); closeDrawer(); rerender(); toast('Saved'); });
  }

  /* ---------- DELIVERIES ---------- */
  let calOffset = 0;
  VIEWS.deliveries = () => {
    const s = S();
    const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + calOffset);
    const y = base.getFullYear(), mo = base.getMonth();
    const startDow = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
    const today = new Date();
    let cells = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div class="hd">${d}</div>`).join('');
    for (let i = 0; i < startDow; i++) cells += '<div></div>';
    for (let d = 1; d <= days; d++) {
      const evs = s.deliveries.filter(x => { const dd = D(x.date); return dd.getFullYear() === y && dd.getMonth() === mo && dd.getDate() === d; });
      const isT = today.getFullYear() === y && today.getMonth() === mo && today.getDate() === d;
      cells += `<div class="d ${isT ? 'today' : ''}"><div class="num">${d}</div>${evs.map(e => `<div class="ev ${e.status === 'tentative' ? 'tent' : e.status === 'delivered' ? 'done' : ''}" data-act="open-del" data-id="${e.id}">${esc(e.name.split(' ')[0])}</div>`).join('')}</div>`;
    }
    const ready = s.customers.filter(c => c.stage === 3);
    return `<div class="view-head"><div><h1>Deliveries</h1><p>Book trailer runs, keep the customer in the loop, and check off the load list before you pull out.</p></div><div class="acts"><button class="btn btn-coral btn-sm" data-act="sched-del">+ Book a delivery</button></div></div>
    <div class="cols">
      <div class="panel2"><h3><span><button class="btn btn-ghost btn-sm" style="padding:.2rem .7rem" data-act="cal" data-d="-1">‹</button> ${base.toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })} <button class="btn btn-ghost btn-sm" style="padding:.2rem .7rem" data-act="cal" data-d="1">›</button></span><span class="src">Navy = booked · Gold = tentative</span></h3><div class="cal">${cells}</div></div>
      <div>
        <div class="panel2"><h3>Ready to ship</h3>${ready.map(c => `<div class="list-item"><div class="thumb">${thumb(c.design)}</div><div style="flex:1"><b>${esc(c.name)}</b><small>${esc(c.town)} · ${c.km} km</small></div><button class="btn btn-coral btn-sm" data-act="sched-del" data-id="${c.id}">Book</button></div>`).join('') || '<p class="muted" style="font-size:.9rem">No bundled kits waiting.</p>'}</div>
        <div class="panel2"><h3>Trailer run sheet</h3>${s.deliveries.filter(d => d.status !== 'delivered').map(d => `<div style="border-bottom:1px solid #f0ebe0;padding:.7rem 0"><div style="display:flex;justify-content:space-between;gap:.5rem"><b style="color:var(--navy)">${fmt(d.date)} · ${esc(d.name)}</b>${pill(d.status)}</div><div class="src">${esc(d.town)} · ${d.km} km · ${esc(d.window)} · ${esc(d.trailer)}</div><div style="font-size:.84rem;margin:.3rem 0">${esc(d.notes)}</div>
          <div style="display:flex;gap:.9rem;flex-wrap:wrap;font-size:.82rem">${[['called', 'Customer confirmed'], ['strapped', 'Load strapped'], ['guide', 'Build guide in bundle'], ['hardware', 'Hardware box']].map(([k, n]) => `<label style="font-weight:500;display:flex;gap:.3rem;align-items:center;margin:0"><input type="checkbox" style="width:16px;height:16px" data-act="del-check" data-id="${d.id}" data-k="${k}" ${d.checklist[k] ? 'checked' : ''}>${n}</label>`).join('')}</div>
          <div class="btn-row"><button class="btn btn-navy btn-sm" style="padding:.35rem .8rem" data-act="delivered" data-id="${d.id}">Mark delivered</button><a class="btn btn-ghost btn-sm" style="padding:.35rem .8rem" target="_blank" href="https://www.google.com/maps/search/${encodeURIComponent(d.town)}">Route</a></div></div>`).join('')}</div>
      </div>
    </div>`;
  };
  function schedForm(cid) {
    const s = S(); const opts = s.customers.filter(c => c.stage <= 4);
    drawer('Book a delivery', 'Customer gets an email and text with the date', `<form id="dform" class="form-grid">
      <div class="full"><label>Customer</label><select name="cid">${opts.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)} · ${esc(c.town)}</option>`).join('')}</select></div>
      <div><label>Date</label><input name="date" type="date" required value="${new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10)}"></div>
      <div><label>Window</label><select name="window"><option>8:00–10:00 AM</option><option>10:00–12:00 PM</option><option>1:00–3:00 PM</option><option>3:00–5:00 PM</option></select></div>
      <div><label>Trailer</label><select name="trailer"><option>20 ft flatbed</option><option>24 ft flatbed</option></select></div>
      <div><label>Status</label><select name="status"><option value="scheduled">Confirmed</option><option value="tentative">Tentative</option></select></div>
      <div class="full"><label>Site notes</label><textarea name="notes" rows="2" placeholder="Gate width, pad ready?, dogs…"></textarea></div>
      <div class="full"><button class="btn btn-coral btn-block">Book &amp; notify customer</button></div></form>`);
    $('#dform').addEventListener('submit', e => {
      e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const c = custById(f.cid);
      S().deliveries.unshift({ id: Store.nextId('D', 'deliveries'), customerId: c.id, name: c.name, town: c.town, km: c.km, date: new Date(f.date + 'T12:00:00').toISOString(), window: f.window, trailer: f.trailer, status: f.status, notes: f.notes || '', checklist: { called: false, strapped: false, guide: false, hardware: false } });
      addUpdate(c, 4, `Delivery booked for ${new Date(f.date + 'T12:00:00').toLocaleDateString('en-CA', { weekday: 'long', month: 'long', day: 'numeric' })}, ${f.window}.`);
      closeDrawer(); location.hash = '#deliveries'; rerender(); toast(`Delivery booked. ${c.name} has been notified.`);
    });
  }

  /* ---------- HANDYMEN ---------- */
  VIEWS.handymen = () => `<div class="view-head"><div><h1>Assembly builders</h1><p>Local builders you send for "Delivered + professional assembly" orders.</p></div><div class="acts"><button class="btn btn-coral btn-sm" data-act="add-builder">+ Add builder</button></div></div>
    <div class="panel2 tw"><table class="t"><thead><tr><th>Name</th><th>Area</th><th>Rate</th><th>Rating</th><th>Jobs</th><th>Availability</th><th>Phone</th><th></th></tr></thead><tbody>${S().handymen.map((h, hi) => `<tr><td><b>${esc(h.name)}</b></td><td>${esc(h.area)}</td><td>${esc(h.rate)}</td><td>★ ${h.rating}</td><td>${h.jobs}</td><td>${h.status === 'Available' ? pill('active').replace('Active', 'Available') : `<span class="pill-s s-contacted">${esc(h.status)}</span>`}</td><td>${esc(h.phone)}</td><td><button class="x-btn" title="Remove" data-act="del-builder" data-i="${hi}">×</button></td></tr>`).join('') || '<tr><td colspan="8" class="muted" style="text-align:center;padding:1.4rem">No builders yet. Press <b>+ Add builder</b> to add the first one.</td></tr>'}</tbody></table></div>
    <div class="panel2"><h3>How assembly works</h3><ol style="margin:0;padding-left:1.2rem;font-size:.92rem;line-height:1.7"><li>The customer picks "Delivered + professional assembly" in the designer. The assembly price is in their quote.</li><li>When you book the delivery, call the nearest available builder from this list.</li><li>Give them the build guide and the site notes from the delivery.</li><li>After the build, update their jobs and rating here.</li></ol></div>`;

  /* ---------- NEWSLETTER ---------- */
  let curIssue = null, nlTab = 'issues';
  const IDEAS = ['Spring: picking the right spot & checking permits', 'Building a gravel pad step by step', 'Father & son build day: tools and game plan', 'Painting your shed: primer, colours and timing', 'Organizing the inside: hooks, shelves and lofts', 'Summer: ventilation and keeping it cool', 'Turning a shed into an office or studio', 'Fall: weather-sealing doors and windows', 'Customer spotlight: a family build story', 'Winter prep: snow load and roof care', 'Holiday gift idea: a build day together', 'Year in review & spring booking opens'];
  VIEWS.newsletter = () => {
    const s = S();
    const subs = s.subscribers.filter(x => x.status === 'active').length;
    const sent = s.issues.filter(i => i.stats);
    const avgOpen = sent.length ? Math.round(sent.reduce((a, i) => a + i.stats.opens / i.stats.sent, 0) / sent.length * 100) : 0;
    const head = `<div class="view-head"><div><h1>Tips &amp; tricks emails</h1><p>One helpful email a month keeps Shedify top of mind until people are ready to buy. ${esc(s.settings.sendDay)}.</p></div>
      <div class="acts"><div class="seg" style="background:#EDEAE2">${[['issues', 'Issues'], ['subs', `Subscribers (${subs})`], ['plan', '12-month plan']].map(([k, n]) => `<button class="${nlTab === k ? 'on' : ''}" data-act="nl-tab" data-t="${k}">${n}</button>`).join('')}</div><button class="btn btn-coral btn-sm" data-act="new-issue">+ New issue</button></div></div>
      <div class="kpis" style="grid-template-columns:repeat(4,1fr)"><div class="kpi"><div class="l">Active subscribers</div><div class="v">${subs}</div></div><div class="kpi"><div class="l">Avg open rate</div><div class="v">${avgOpen}%</div><div class="d">industry avg ~35–40%</div></div><div class="kpi"><div class="l">Issues sent</div><div class="v">${sent.length}</div></div><div class="kpi"><div class="l">Next send</div><div class="v" style="font-size:1.2rem">${(s.issues.find(i => i.status === 'scheduled') || {}).sendDate || '—'}</div></div></div>`;
    if (nlTab === 'subs') return head + `<div class="panel2 tw"><h3>Subscribers <span style="display:flex;gap:.5rem"><input id="new-sub" type="email" placeholder="add@email.com" style="width:220px;padding:.45rem .7rem"><button class="btn btn-navy btn-sm" data-act="add-sub">Add</button><button class="btn btn-ghost btn-sm" data-act="export-subs">Export CSV</button></span></h3><table class="t"><thead><tr><th>Email</th><th>Name</th><th>Source</th><th>Joined</th><th>Status</th></tr></thead><tbody>${s.subscribers.map(x => `<tr><td>${esc(x.email)}</td><td>${esc(x.name || '—')}</td><td class="src">${esc(x.source)}</td><td>${fmtY(x.joined)}</td><td>${pill(x.status)}</td></tr>`).join('')}</tbody></table></div>`;
    if (nlTab === 'plan') return head + `<div class="panel2"><h3>Suggested 12-month content plan</h3><p class="muted" style="font-size:.9rem">Seasonal topics that match what Manitoba shed owners are thinking about each month. Click one to start a draft.</p><div class="mod-grid">${IDEAS.map((t, i) => `<div class="mod" style="cursor:pointer" data-act="idea" data-i="${i}"><b>${new Date(2027, (i + 2) % 12, 1).toLocaleDateString('en-CA', { month: 'long' })}</b>${esc(t)}</div>`).join('')}</div></div>`;
    const iss = s.issues.find(i => i.id === curIssue) || s.issues.find(i => i.status === 'scheduled') || s.issues[0]; curIssue = iss.id;
    const ro = iss.status === 'sent';
    return head + `<div class="split" style="grid-template-columns:300px 1fr">
      <div>${s.issues.slice().sort((a, b) => b.month.localeCompare(a.month)).map(i => `<div class="issue-card ${i.id === iss.id ? 'on' : ''}" data-act="pick-issue" data-id="${i.id}"><div style="display:flex;justify-content:space-between;gap:.4rem"><span class="src">${new Date(i.month + '-15').toLocaleDateString('en-CA', { month: 'long', year: 'numeric' })}</span>${pill(i.status)}</div><b>${esc(i.title)}</b>${i.stats ? `<div class="src">${Math.round(i.stats.opens / i.stats.sent * 100)}% opened · ${i.stats.clicks} clicks</div>` : `<div class="src">${i.status === 'scheduled' ? 'Sends ' + i.sendDate : 'Draft'}</div>`}</div>`).join('')}</div>
      <div class="cols" style="grid-template-columns:1fr 1fr">
        <div class="panel2"><h3>${ro ? 'Sent issue (read-only)' : 'Edit issue'}</h3>
          <label>Title</label><input data-f="title" value="${esc(iss.title)}" ${ro ? 'disabled' : ''}>
          <label style="margin-top:.6rem">Email subject line</label><input data-f="subject" value="${esc(iss.subject)}" ${ro ? 'disabled' : ''}>
          <label style="margin-top:.6rem">Preview text</label><input data-f="preheader" value="${esc(iss.preheader)}" ${ro ? 'disabled' : ''}>
          <label style="margin-top:.6rem">Send date</label><input type="date" data-f="sendDate" value="${iss.sendDate}" ${ro ? 'disabled' : ''}>
          <div class="sub-label">Sections</div>
          ${iss.sections.map((sec, i) => `<div class="sec-edit"><input data-sec="${i}" data-k="h" value="${esc(sec.h)}" ${ro ? 'disabled' : ''}><textarea rows="3" data-sec="${i}" data-k="body" ${ro ? 'disabled' : ''}>${esc(sec.body)}</textarea>${ro ? '' : `<button class="btn btn-ghost btn-sm" style="padding:.25rem .7rem" data-act="del-sec" data-i="${i}">Remove</button>`}</div>`).join('')}
          ${ro ? `<div class="kpis" style="grid-template-columns:repeat(3,1fr);margin:0"><div class="kpi"><div class="l">Sent</div><div class="v">${iss.stats.sent}</div></div><div class="kpi"><div class="l">Opened</div><div class="v">${Math.round(iss.stats.opens / iss.stats.sent * 100)}%</div></div><div class="kpi"><div class="l">Clicks</div><div class="v">${iss.stats.clicks}</div></div></div>` : `<div class="btn-row"><button class="btn btn-ghost btn-sm" data-act="add-sec">+ Section</button><button class="btn btn-ghost btn-sm" data-act="test-issue">Send test to me</button></div>
          <div class="btn-row"><button class="btn btn-navy btn-sm" data-act="sched-issue">${iss.status === 'scheduled' ? 'Update schedule' : 'Schedule'}</button><button class="btn btn-coral btn-sm" data-act="send-issue">Send now to ${subs}</button></div>`}
        </div>
        <div class="email-preview"><div class="src" style="margin-bottom:.5rem">Inbox preview: <b>${esc(iss.subject)}</b> · ${esc(iss.preheader)}</div><div id="email-prev">${emailHTML(iss)}</div></div>
      </div></div>`;
  };
  function emailHTML(iss) {
    return `<div class="email"><div class="eh"><img src="assets/img/logo-white.png" alt="Shedify"><span>Shed tips · ${new Date(iss.month + '-15').toLocaleDateString('en-CA', { month: 'long' })}</span></div>
      <div class="hero-e"><div style="font-family:var(--script);color:var(--coral);font-size:1.6rem;line-height:1">Pete Fehr's tips &amp; tricks</div><h2>${esc(iss.title)}</h2><div class="muted" style="font-size:.88rem">${esc(iss.preheader)}</div></div>
      <div class="eb">${iss.sections.map(s => `<h4>${esc(s.h)}</h4><p style="margin:0">${esc(s.body)}</p>`).join('')}
      <div style="background:var(--sand);border-radius:10px;padding:1rem;margin-top:1.2rem;text-align:center"><b style="color:var(--navy)">Planning a shed this year?</b><br><span style="font-size:.85rem" class="muted">Design yours and get a delivered price in 2 minutes.</span><br><span class="btn btn-coral btn-sm" style="margin-top:.6rem">Design my shed</span></div></div>
      <div class="ef">Shedify · Southern Manitoba · You're getting this because you signed up for shed tips.<br><u>Unsubscribe</u></div></div>`;
  }
  AFTER.newsletter = () => {
    const iss = S().issues.find(i => i.id === curIssue); if (!iss || nlTab !== 'issues') return;
    $('#view').addEventListener('input', e => {
      if (e.target.dataset.f) iss[e.target.dataset.f] = e.target.value;
      else if (e.target.dataset.sec) iss.sections[+e.target.dataset.sec][e.target.dataset.k] = e.target.value;
      else return;
      Store.save(); $('#email-prev').innerHTML = emailHTML(iss);
    });
  };

  /* ---------- CATALOG ---------- */
  VIEWS.catalog = () => `<div class="view-head"><div><h1>Catalog models</h1><p>The ready-made kits on the website. Customers never see prices: each one is priced for you from your <a href="#materials">materials list</a>.</p></div></div>
    <div class="panel2 tw"><table class="t"><thead><tr><th></th><th>Model</th><th>Style</th><th>Size</th><th>Your cost</th><th>Quote price</th><th>Profit</th><th></th></tr></thead><tbody>
    ${JPF.MODELS.map(m => { const q = JPF.quote(m); return `<tr><td style="width:90px"><div style="height:56px">${thumb(m)}</div></td><td><b>${m.name}</b><div class="src">${(m.tags || []).join(' · ')}</div></td><td>${JPF.STYLES[m.style].name}</td><td>${m.width}×${m.depth}</td><td class="src">${money(q.cost)}</td><td><b>${money(q.total)}</b></td><td class="src">${money(q.profit)} (${Math.round(q.profit / q.total * 100)}%)</td><td><a class="btn btn-ghost btn-sm" style="padding:.3rem .7rem" target="_blank" href="catalog.html?open=${m.id}">View</a></td></tr>`; }).join('')}
    </tbody></table><p class="note">Delivery is added per quote from the customer's distance. To change these prices, change material costs, labour or markup on the Materials &amp; costing screen.</p></div>`;

  /* ---------- WEBSITE VISITORS (visitors.js) ---------- */
  Object.assign(VIEWS, { visitors: () => Visitors.view() }); AFTER.visitors = () => Visitors.after({ $, esc, SITE, thumb, rel, fmt });

  /* ---------- REPORTS ---------- */
  VIEWS.reports = () => {
    const s = S();
    const by = {}; s.leads.forEach(l => { const b = by[l.source] = by[l.source] || { n: 0, won: 0, val: 0 }; b.n++; if (l.status === 'won') { b.won++; b.val += lq(l); } });
    const max = Math.max(...Object.values(by).map(b => b.n));
    const n = s.leads.length, q = s.leads.filter(l => ['quoted', 'won'].includes(l.status)).length, w = s.leads.filter(l => l.status === 'won').length;
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], rev = [4200, 9800, 15600, 11200, 16900, 12255];
    const mr = Math.max(...rev);
    return `<div class="view-head"><div><h1>Reports</h1><p>Which ads and listings bring in real buyers, and how the season is tracking. <span class="placeholder-flag">sample numbers</span></p></div></div>
    <div class="cols">
      <div class="panel2"><h3>Leads by source</h3><div class="chartbars">${Object.entries(by).sort((a, b) => b[1].n - a[1].n).map(([k, b]) => `<div class="r"><span>${esc(k)}</span><div class="bar"><i style="width:${b.n / max * 100}%"></i></div><span><b>${b.n}</b> · ${b.won} won</span></div>`).join('')}</div></div>
      <div class="panel2"><h3>Sales funnel</h3><div class="chartbars">
        <div class="r"><span>Leads</span><div class="bar"><i style="width:100%"></i></div><b>${n}</b></div>
        <div class="r"><span>Quoted</span><div class="bar"><i class="coral" style="width:${q / n * 100}%"></i></div><b>${q}</b></div>
        <div class="r"><span>Won</span><div class="bar"><i class="gold" style="width:${w / n * 100}%"></i></div><b>${w}</b></div></div>
        <p class="muted" style="font-size:.88rem;margin-top:1rem">Lead → sale conversion: <b>${Math.round(w / n * 100)}%</b>. Average order: <b>${money(s.customers.reduce((a, c) => a + c.total, 0) / s.customers.length)}</b>.</p></div>
    </div>
    <div class="panel2"><h3>Sales by month</h3><div style="display:flex;align-items:flex-end;gap:1rem;height:220px;padding-top:1rem">${months.map((m, i) => `<div style="flex:1;text-align:center"><div style="font-size:.75rem;font-weight:700;color:var(--navy)">${money(rev[i])}</div><div style="height:${rev[i] / mr * 160}px;background:${i === 5 ? 'var(--coral)' : 'var(--navy)'};border-radius:8px 8px 0 0;margin-top:.3rem"></div><div class="src" style="margin-top:.3rem">${m}</div></div>`).join('')}</div></div>`;
  };

  /* ---------- RESEARCH ---------- */

  /* ---------- SETTINGS ---------- */
  VIEWS.settings = () => { const st = S().settings; return `<div class="view-head"><div><h1>Settings</h1><p>Business details shown on shedifykits.com and used in emails.</p></div></div>
    <div class="cols"><div class="panel2"><form id="sform" class="form-grid">
      ${[['business', 'Business name'], ['owner', 'Owner'], ['phone', 'Phone (shown on the website)'], ['email', 'Email (shown on the website)'], ['base', 'Service area (shown on the website)'], ['sendDay', 'Newsletter send day']].map(([k, n]) => `<div class="${k === 'base' || k === 'sendDay' ? 'full' : ''}"><label>${n}</label><input name="${k}" value="${esc(st[k])}"></div>`).join('')}
      <div class="full"><label>Business WhatsApp number (customers' designs go here)</label><input name="whatsapp" value="${esc(st.whatsapp || '')}" placeholder="14317379930"><div class="src">Country code + number, digits only, e.g. 14317379930.</div></div>
      <div class="full"><label>Email me new quote requests at</label><input name="notifyEmail" type="email" value="${esc(st.notifyEmail || '')}" placeholder="pete@example.com"><div class="src">Leave blank for no email alerts. Check your spam folder for the first one.</div></div>
      <div class="full"><label>Website address</label><input name="siteUrl" value="${esc(st.siteUrl || '')}" placeholder="https://shedifykits.com"></div>
      <div class="full"><button class="btn btn-navy">Save settings</button></div></form></div>
      <div>
      <div class="panel2"><h3>Your password</h3><form id="pwform" class="form-grid">
        <div class="full"><label>Current password</label><input name="current" type="password" autocomplete="current-password" required></div>
        <div class="full"><label>New password (8+ characters)</label><input name="password" type="password" autocomplete="new-password" minlength="8" required></div>
        <div class="full"><button class="btn btn-navy btn-sm">Change password</button></div></form></div>
      <div class="panel2" style="margin-top:1rem"><h3>Team logins</h3><div id="users"><p class="muted">Loading…</p></div>
        <form id="uform" class="form-grid" style="margin-top:.8rem">
          <div><label>Name</label><input name="name" required></div><div><label>Username or email</label><input name="username" required autocapitalize="none"></div>
          <div class="full"><label>Temporary password (8+ characters)</label><input name="password" type="text" minlength="8" required></div>
          <div class="full"><button class="btn btn-ghost btn-sm">+ Add login</button></div></form></div>
      <div class="panel2" style="margin-top:1rem"><h3>Data</h3><p class="muted" style="font-size:.9rem">Everything is saved on the server automatically, with a daily backup kept for 30 days.</p>
        <div class="btn-row"><button class="btn btn-ghost btn-sm" data-act="export-all">Download a copy (backup file)</button><button class="btn btn-ghost btn-sm" data-act="load-sample">Add sample data</button><button class="btn btn-coral btn-sm" data-act="clear-sample">Clear all leads, customers &amp; orders</button></div></div>
      </div></div>`; };
  async function loadUsers() {
    const el = $('#users'); if (!el) return;
    try { const j = await Store.api('auth.php', { method: 'POST', body: { action: 'users' } }); el.innerHTML = j.users.map(u => `<div class="list-item" style="cursor:default"><div style="flex:1"><b>${esc(u.name)}</b><small>${esc(u.username)} · ${u.role}</small></div>${ME && u.username === ME.username ? '<span class="src">you</span>' : `<button class="btn btn-ghost btn-sm" data-act="remove-user" data-id="${esc(u.username)}">Remove</button>`}</div>`).join(''); }
    catch (e) { el.innerHTML = `<p class="muted">${esc(e.message)}</p>`; }
  }
  AFTER.settings = () => {
    $('#sform').addEventListener('submit', e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); f.whatsapp = String(f.whatsapp || '').replace(/\D/g, ''); Object.assign(S().settings, f); Store.save(); document.querySelectorAll('.site-link').forEach(a => { a.href = SITE(); }); toast('Settings saved. The website shows the new contact details within a few minutes.'); });
    $('#pwform').addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { await Store.api('auth.php', { method: 'POST', body: { action: 'password', current: f.current, password: f.password } }); e.target.reset(); toast('Password changed'); } catch (er) { toast(er.message); } });
    $('#uform').addEventListener('submit', async e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { await Store.api('auth.php', { method: 'POST', body: Object.assign({ action: 'add-user' }, f) }); e.target.reset(); loadUsers(); toast(`Login added for ${f.name}. Give them the temporary password and ask them to change it.`); } catch (er) { toast(er.message); } });
    loadUsers();
  };

  /* ================= ACTIONS ================= */
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (e.target.closest('.kcard') && !el && location.hash.startsWith('#leads')) { openLead(e.target.closest('.kcard').dataset.lead); return; }
    if (!el) return;
    const a = el.dataset.act, id = el.dataset.id;
    const s = S();
    switch (a) {
      case 'close-drawer': closeDrawer(); break;
      case 'toast': toast(el.dataset.msg); break;
      case 'add-builder': miniForm('Add a builder', [['name', 'Name'], ['phone', 'Phone'], ['area', 'Area they cover', 'wide'], ['rate', 'Rate (e.g. $50/hr)'], ['status', 'Availability', '', 'Available']], f => s.handymen.push({ name: f.name, phone: f.phone, area: f.area, rate: f.rate, status: f.status || 'Available', rating: 5, jobs: 0 })); break;
      case 'del-builder': { const h = s.handymen[+el.dataset.i]; if (h && confirm(`Remove ${h.name}?`)) { s.handymen.splice(+el.dataset.i, 1); Store.save(); rerender(); } break; }
      case 'add-stock': miniForm('Add a stock item', [['name', 'Item', 'wide'], ['unit', 'Unit (pcs, sheets…)', '', 'pcs'], ['onHand', 'On hand', 'number', 0], ['reorderAt', 'Reorder when below', 'number', 0], ['perShed', 'Used per shed (about)', 'number', 0], ['supplier', 'Supplier']], f => s.inventory.push({ sku: 'ITM-' + Date.now().toString(36).toUpperCase().slice(-4), name: f.name, unit: f.unit || 'pcs', onHand: +f.onHand || 0, reorderAt: +f.reorderAt || 0, perShed: +f.perShed || 0, supplier: f.supplier || '' })); break;
      case 'new-lead': e.preventDefault(); if (!location.hash.startsWith('#leads')) location.hash = '#leads';
        drawer('Add a lead', 'Phone call, walk-in, Marketplace message…', `<form id="lform" class="form-grid"><div class="full"><label>Name</label><input name="name" required></div><div><label>Phone</label><input name="phone"></div><div><label>Email</label><input name="email" type="email"></div><div><label>Town</label><input name="town"></div><div><label>Source</label><select name="source"><option>Facebook Marketplace</option><option>Walk-in / phone</option><option>Google Ads</option><option>Facebook Ads</option><option>Kijiji</option><option>Referral</option><option>Website configurator</option></select></div><div class="full"><label>Interested in</label><select name="model">${JPF.MODELS.map(m => `<option value="${m.id}">${m.name} ${m.width}×${m.depth}</option>`).join('')}</select></div><div class="full"><label>Notes</label><textarea name="notes" rows="2"></textarea></div><div class="full"><button class="btn btn-coral btn-block">Save lead</button></div></form>`);
        $('#lform').addEventListener('submit', ev => { ev.preventDefault(); const f = Object.fromEntries(new FormData(ev.target)); const m = JPF.MODELS.find(x => x.id === f.model); Store.addLead({ name: f.name, phone: f.phone, email: f.email, town: f.town, km: 0, source: f.source, interest: `${m.name} ${m.width}×${m.depth}`, value: m.price, design: Object.assign({}, m), notes: f.notes ? [{ at: now(), text: f.notes }] : [] }); closeDrawer(); rerender(); toast('Lead added'); });
        break;
      case 'lead-note': { const l = leadById(id); const t = $('#note-text').value.trim(); if (!t) return; l.notes.push({ at: now(), text: t }); Store.save(); openLead(id); break; }
      case 'lead-quote': newQuoteForm(leadById(id)); break;
      case 'lead-won': { const l = leadById(id); convertLead(l); closeDrawer(); location.hash = '#customers'; break; }
      case 'open-quote': openQuote(id); break;
      case 'new-quote': newQuoteForm(null); break;
      case 'quote-send': { const q = s.quotes.find(x => x.id === id); const lw = s.leads.find(x => x.name === q.name) || { name: q.name }; const qt = JPF.quote(q.design); const msg = `Hi ${q.name.split(' ')[0]}, here is your Shedify quote ${q.id}.\n\n${q.model}\nDelivered price: ${money(qt.total)} (before tax)\nDeposit to book your build slot (30%): ${money(qt.total * .3)}\n\nThis price is good for 30 days. Reply here and we'll book you in.\n\n${S().settings.owner || 'Pete Fehr'}, Shedify`; if (!sendVia(el.dataset.via || 'log', lw, `Your Shedify quote ${q.id}`, msg)) break; q.status = 'sent'; q.expires = new Date(Date.now() + 30 * 864e5).toISOString(); Store.save(); Store.log(`Quote ${q.id} sent to ${q.name}`); rerender(); openQuote(id); toast(`Quote ${q.id} marked as sent.`); break; }
      case 'quote-accept': { const q = s.quotes.find(x => x.id === id); q.status = 'accepted'; const total = JPF.quote(q.design).total; let c = s.customers.find(x => x.name === q.name); if (!c) { const l = s.leads.find(x => x.name === q.name) || {}; c = { id: Store.nextId('C', 'customers'), name: q.name, email: l.email || '', phone: l.phone || '', town: l.town || '', km: q.design.km || 0, model: q.model, design: q.design, total, deposit: Math.round(total * .3), paid: Math.round(total * .3), stage: 0, tier: JPF.PRICING.tiers[q.design.tier || 'delivered'].name, since: now(), updates: [] }; s.customers.unshift(c); if (l.id) l.status = 'won'; addUpdate(c, 0, TEMPLATES[0]); } Store.save(); rerender(); closeDrawer(); toast(`${q.name}'s order is in the production queue.`); break; }
      case 'quote-pdf': toast('In the live version this downloads a branded PDF quote.'); break;
      case 'pick-cust': curCust = id; location.hash = '#customers/' + id; break;
      case 'advance': { const c = custById(id); const ns = Math.min(6, c.stage + 1); if (ns === 4 && !s.deliveries.find(d => d.customerId === c.id && d.status !== 'delivered')) { schedForm(c.id); break; } addUpdate(c, ns, TEMPLATES[ns], ns === 2 || ns === 3); rerender(); toast(`${c.name} moved to "${STAGES[ns]}". Update emailed.`); break; }
      case 'send-update': { const c = custById(id); const st = +$('#u-stage').value; const txt = $('#u-text').value; const via = el.dataset.via; if (!sendVia(via, c, `Your Shedify shed: ${STAGES[st]}`, txt)) break; addUpdate(c, st, txt, false, via); rerender(); toast(via === 'log' ? 'Update logged' : `Update ready to send to ${c.name}. It's in their history.`); break; }
      case 'record-pay': { const c = custById(id); const amt = Math.round(prompt(`Payment received from ${c.name} (owing ${money(c.total - c.paid)}):`, c.total - c.paid) || 0); if (amt > 0) { c.paid += amt; Store.save(); Store.log(`Payment ${money(amt)} from ${c.name}`); rerender(); toast(`Recorded ${money(amt)}`); } break; }
      case 'cutlist': { const c = custById(id); drawer('Cut list & materials', `${esc(c.name)} · ${esc(c.model)}`, `<div class="art-box">${thumb(c.design)}</div><table class="t"><thead><tr><th>Item</th><th>Unit</th><th>Qty</th></tr></thead><tbody>${bom(c.design).map(r => `<tr><td>${esc(r[0])}</td><td class="src">${r[1]}</td><td><b>${r[2]}</b></td></tr>`).join('')}</tbody></table><p class="note">Rough take-off generated from the design. Pete's real cut lists per model would replace these formulas.</p><div class="btn-row"><button class="btn btn-navy btn-sm" onclick="window.print()">Print</button></div>`); break; }
      case 'portal': portal(custById(id)); break;
      case 'reorder': { const i = s.inventory.find(x => x.sku === el.dataset.sku); const qty = Math.max(i.reorderAt * 2 - i.onHand, i.perShed * 4); i.onHand += qty; Store.save(); Store.log(`Purchase order: ${qty} ${i.unit} ${i.name}`); rerender(); toast(`Order of ${qty} ${i.unit} from ${i.supplier} logged and added to stock.`); break; }
      case 'print-board': window.print(); break;
      case 'sched-del': schedForm(id); break;
      case 'cal': calOffset += +el.dataset.d; rerender(); break;
      case 'open-del': { const d = s.deliveries.find(x => x.id === id); drawer(`Delivery ${d.id}`, `${esc(d.name)} · ${pill(d.status)}`, `<dl class="kv"><dt>Date</dt><dd>${fmtY(d.date)} · ${esc(d.window)}</dd><dt>Where</dt><dd>${esc(d.town)} (${d.km} km)</dd><dt>Trailer</dt><dd>${esc(d.trailer)}</dd><dt>Notes</dt><dd>${esc(d.notes)}</dd></dl>${d.status !== 'delivered' ? `<button class="btn btn-navy btn-sm" data-act="delivered" data-id="${d.id}">Mark delivered</button>` : ''}`); break; }
      case 'del-check': { const d = s.deliveries.find(x => x.id === id); d.checklist[el.dataset.k] = el.checked; if (el.dataset.k === 'called' && el.checked) d.status = 'scheduled'; Store.save(); break; }
      case 'delivered': { const d = s.deliveries.find(x => x.id === id); d.status = 'delivered'; const c = custById(d.customerId); if (c) addUpdate(c, 5, TEMPLATES[5], true); Store.save(); closeDrawer(); rerender(); toast(`Delivered! ${d.name} got a "delivered" update and their build guide link.`); break; }
      case 'nl-tab': nlTab = el.dataset.t; rerender(); break;
      case 'pick-issue': curIssue = id; rerender(); break;
      case 'new-issue': case 'idea': { const i = el.dataset.i; const last = s.issues.map(x => x.month).sort().pop(); const [yy, mm] = last.split('-').map(Number); const nm = new Date(yy, mm, 1); const month = `${nm.getFullYear()}-${String(nm.getMonth() + 1).padStart(2, '0')}`; const title = i != null ? IDEAS[+i] : 'New tips & tricks issue'; const iss = { id: 'N-' + (Math.max(...s.issues.map(x => +x.id.split('-')[1])) + 1), month, title, subject: title, preheader: 'Practical tips from Pete Fehr, 20+ years on the tools.', status: 'draft', sendDate: `${month}-02`, stats: null, sections: [{ h: 'The big idea', body: 'Write the main tip here.' }, { h: 'Pete Fehr\'s pro tip', body: 'A trick from 20 years on the job.' }, { h: 'Father & son corner', body: 'A small job to do together this month.' }] }; s.issues.push(iss); Store.save(); curIssue = iss.id; nlTab = 'issues'; rerender(); toast('Draft created'); break; }
      case 'add-sec': { const iss = s.issues.find(x => x.id === curIssue); iss.sections.push({ h: 'New section', body: '' }); Store.save(); rerender(); break; }
      case 'del-sec': { const iss = s.issues.find(x => x.id === curIssue); iss.sections.splice(+el.dataset.i, 1); Store.save(); rerender(); break; }
      case 'test-issue': toast('Sending emails from the CRM comes in a later update.'); break;
      case 'sched-issue': { const iss = s.issues.find(x => x.id === curIssue); iss.status = 'scheduled'; Store.save(); Store.log(`Newsletter "${iss.title}" scheduled for ${iss.sendDate}`); rerender(); toast(`Scheduled for ${iss.sendDate}`); break; }
      case 'send-issue': { const iss = s.issues.find(x => x.id === curIssue); const n = s.subscribers.filter(x => x.status === 'active').length; iss.status = 'sent'; iss.sendDate = new Date().toISOString().slice(0, 10); iss.stats = null; Store.save(); Store.log(`Newsletter "${iss.title}" sent to ${n} subscribers`); rerender(); toast(`Marked as sent. To email it now, export the subscriber list (CSV) and send it from your email tool.`); break; }
      case 'add-sub': { const v = $('#new-sub').value.trim(); if (v) { Store.addSubscriber(v, 'Added by Pete'); rerender(); toast('Subscriber added'); } break; }
      case 'export-subs': { const csv = 'email,name,source,joined,status\n' + s.subscribers.map(x => [x.email, x.name, x.source, x.joined.slice(0, 10), x.status].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'); const aEl = document.createElement('a'); aEl.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); aEl.download = 'shedify-subscribers.csv'; aEl.click(); break; }
      case 'save-prices': { document.querySelectorAll('[data-price]').forEach(i => { const m = JPF.MODELS.find(x => x.id === i.dataset.price); const v = +i.value; if (v && v !== JPF.quote(m).total) s.priceOverrides[m.id] = v; else delete s.priceOverrides[m.id]; }); Store.save(); toast('Prices saved. The website catalog now shows them.'); break; }
      case 'reset-prices': s.priceOverrides = {}; Store.save(); rerender(); toast('Prices reset'); break;
      case 'mat-add': { const b = book(); b.materials.push({ id: 'm' + Date.now(), name: 'New material', unit: 'pcs', cost: 0, qty: 1, per: 1, basis: 'each', waste: 0, supplier: '', style: 'all' }); if (location.hash !== '#materials') location.hash = '#materials'; matEditor(b.materials.length - 1, true); break; }
      case 'mat-cancel-new': { const b = book(); b.materials.splice(+id, 1); closeDrawer(); break; }
      case 'mat-edit': matEditor(+id); break;
      case 'mat-bulk': matBulk(); break;
      case 'mat-cat': matCat = id; document.querySelectorAll('.mat-cats button').forEach(x => x.classList.toggle('on', x.dataset.id === id)); matFilter(); break;
      case 'mat-clear': matCat = 'all'; matQ = ''; matSup = ''; rerender(); break;
      case 'mt-toggle': matTest[id] = !matTest[id]; rerender(); break;
      case 'mat-del': { const b = book(); const m = b.materials[+id]; if (m && confirm(`Remove "${m.name}" from your materials list?`)) { b.materials.splice(+id, 1); Store.save(); closeDrawer(); rerender(); toast(`Removed ${m.name}`); } break; }
      case 'mat-reset': if (confirm('Replace your whole materials list and rates with the sample list? Your own prices will be lost.')) { s.costing = JSON.parse(JSON.stringify(JPF.COSTING_DEFAULT)); Store.save(); rerender(); toast('Sample materials list restored'); } break;
      case 'clear-sample': if (confirm('Remove all leads, customers, quotes, deliveries, subscribers and handymen? Your materials list and settings stay.')) { Store.clearSample(); rerender(); toast('Cleared'); } break;
      case 'load-sample': Store.loadSample(); rerender(); toast('Sample data added'); break;
      case 'export-all': { const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([JSON.stringify(S(), null, 1)], { type: 'application/json' })); a2.download = `shedify-crm-backup-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a2); a2.click(); a2.remove(); break; }
      case 'remove-user': if (confirm(`Remove the login for ${id}?`)) Store.api('auth.php', { method: 'POST', body: { action: 'remove-user', username: id } }).then(loadUsers).catch(er => toast(er.message)); break;
    }
  });
  document.addEventListener('input', e => { if (e.target.id === 'mat-q') { matQ = e.target.value; matFilter(); } });
  // materials screen: save edits as they happen
  document.addEventListener('change', e => {
    if (!S()) return;
    const t = e.target, b = S().costing;
    if (t.dataset.priceI != null) { const m = b.materials[+t.dataset.priceI]; if (m) { m.cost = Math.max(0, +t.value || 0); Store.save(); setTimeout(() => { const ae = document.activeElement, d = ae && ae.dataset || {}; const sel = d.priceI != null ? `[data-price-i="${d.priceI}"]` : d.act && d.id != null ? `[data-act="${d.act}"][data-id="${d.id}"]` : null; rerender(); const nx = sel && document.querySelector(sel); if (nx) { nx.focus(); if (nx.select) nx.select(); } }, 0); toast(`${m.name}: $${m.cost.toFixed(2)} per ${one(m.unit)}`); } return; }
    if (t.id === 'mat-sup') { matSup = t.value; matFilter(); return; }
    if (t.closest('#costset') && t.dataset.f) { b.settings[t.dataset.f] = Math.max(0, +t.value || 0); Store.save(); rerender(); return; }
    if (t.closest('#mtest') && t.dataset.t) { const k = t.dataset.t; matTest[k] = t.type === 'checkbox' ? t.checked : ['width', 'depth', 'sideWindows'].includes(k) ? +t.value : t.value; rerender(); return; }
  });
  document.addEventListener('change', e => {
    if (e.target.dataset.act === 'lead-status') { setLeadStatus(leadById(e.target.dataset.id), e.target.value); openLead(e.target.dataset.id); }
  });
  $('#drawer-bg').addEventListener('click', closeDrawer);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  $('#burger').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#search').addEventListener('keydown', e => { if (e.key === 'Enter') { leadFilter.q = e.target.value; location.hash = '#leads'; rerender(); } });

  /* ---------- start: signed in already? first run? ---------- */
  Store.api('auth.php?action=status').then(j => {
    if (j.user) { ME = j.user; return openApp(); }
    showForm(j.setup ? '#setup-form' : '#login-form');
  }).catch(fatal);
})();
