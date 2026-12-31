/* Shedify CRM: the "Website visitors" page. Numbers come from api/metrics.php. */
(function (global) {
  const C1 = '#4a5fa5', C2 = '#b8643c'; // visitors, designers (checked for colour blindness)
  const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['12w', '12 weeks'], ['12m', '12 months']];
  const BEFORE = { today: 'yesterday by now', '7d': 'the 7 days before', '30d': 'the 30 days before', '12w': 'the 12 weeks before', '12m': 'the 12 months before' };
  const PAGES = { 'index.html': 'Home', 'design.html': 'Design your shed', 'catalog.html': 'Ready-made kits', 'save.html': 'How you save', 'about.html': 'Meet Pete Fehr', 'family.html': 'Build it together', 'faq.html': 'Questions', 'winnipeg-sheds.html': 'Ad page (Winnipeg)', 'privacy.html': 'Privacy', '404.html': 'Page not found', other: 'Other' };
  const ACTS = { picture: 'Downloaded the picture', wa_self: 'Sent it to their own WhatsApp', save: 'Saved it on their device', link: 'Copied the link', quote: 'Asked for a quote', wa_us: 'Sent it to us on WhatsApp' };
  const EXTRAS = { sideWindows: 'Side windows', doorWindow: 'Window in the door', shutters: 'Shutters', ramp: 'Ramp', loft: 'Storage loft', shelving: 'Shelving', workbench: 'Workbench', floorUpgrade: 'Heavier floor', factoryPaint: 'Finished siding' };
  const TIERS = { kit: 'Pick up the kit', delivered: 'Delivered', assembled: 'Delivered and built' };
  const DEV = { phone: 'Phone', tablet: 'Tablet', computer: 'Computer' };
  const HOW = { typed: 'typed', ad: 'Google ad', net: 'guess' };
  const POSTAL = /^[A-Z]\d[A-Z]$/;

  let range = '30d', data = null, error = '', H = null, ask = 0;
  const num = n => Number(n || 0).toLocaleString('en-CA');
  const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '–';
  const dur = s => s < 60 ? `${s} sec` : `${Math.floor(s / 60)} min ${s % 60} sec`;
  const day = (k, o) => new Date(k + 'T12:00:00').toLocaleDateString('en-CA', o || { month: 'short', day: 'numeric' });
  const e = v => H.esc(v);

  function slot(k, unit, long) {
    if (unit === 'hour') { const h = +k.slice(11, 13); return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`; }
    if (unit === 'month') return day(k, { month: long ? 'long' : 'short', year: long ? 'numeric' : undefined });
    return unit === 'week' && long ? `Week of ${day(k)}` : day(k);
  }
  function change(now, was) {
    if (!data.before) return '';
    const t = was === now ? 'Same as' : `${now > was ? '▲' : '▼'} ${num(Math.abs(now - was))} ${now > was ? 'more' : 'fewer'} than`;
    return `<div class="d ${now < was ? 'warn' : ''}">${t} ${BEFORE[data.range]}</div>`;
  }
  const kpi = (label, k, note) => `<div class="kpi"><div class="l">${label}</div><div class="v">${num(data.totals[k])}</div>${change(data.totals[k], data.before && data.before[k])}<div class="src">${note}</div></div>`;
  /* rows: [label, count, tooltip] */
  const bars = (rows, total, empty) => { const max = Math.max(1, ...rows.map(r => r[1])); return rows.length ? `<div class="chartbars vz-bars">${rows.map(r => `<div class="r" tabindex="0" data-tip="${e(r[0])}|${num(r[1])}${total ? ` of ${num(total)} (${pct(r[1], total)})` : ''}"><span>${e(r[0])}</span><div class="bar"><i style="width:${r[1] / max * 100}%"></i></div><b>${num(r[1])}</b></div>`).join('')}</div>` : `<p class="muted vz-none">${empty}</p>`; };
  const table = (head, rows) => `<div class="tw"><table class="t vz-t"><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td${i ? ' class="n"' : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const cnt = (n, of) => `${num(n)}${n && of ? ` <span class="src">${pct(n, of)}</span>` : ''}`;

  /* ---------- line chart: visitors and people designing, on one scale ---------- */
  function chart(w) {
    const s = data.series, h = 300, L = 34, R = 14, T = 12, B = 26, pw = w - L - R, ph = h - T - B;
    const top = Math.max(1, ...s.map(x => x.visitors)), step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000, 20000, 50000].find(n => top / n <= 4) || Math.ceil(top / 4), max = Math.ceil(top / step) * step;
    const X = i => L + (s.length === 1 ? pw / 2 : pw * i / (s.length - 1)), Y = v => T + ph * (1 - v / max);
    let g = '';
    for (let v = 0; v <= max; v += step) g += `<line x1="${L}" x2="${w - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#ECE8E0"/><text x="${L - 8}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`;
    const every = Math.max(1, Math.ceil(s.length / Math.max(2, Math.floor(pw / 64))));
    s.forEach((x, i) => { if ((s.length - 1 - i) % every === 0) g += `<text x="${X(i)}" y="${h - 6}" text-anchor="${s.length > 1 && i === s.length - 1 ? 'end' : s.length > 1 && i === 0 ? 'start' : 'middle'}">${slot(x.at, data.unit)}</text>`; });
    const line = (k, c) => `<polyline points="${s.map((x, i) => `${X(i)},${Y(x[k])}`).join(' ')}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` + (s.length ? `<circle cx="${X(s.length - 1)}" cy="${Y(s[s.length - 1][k])}" r="4" fill="${c}" stroke="#fff" stroke-width="2"/>` : '');
    return { svg: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Visitors and people designing over time. The table below has every number.">${g}${line('visitors', C1)}${line('designers', C2)}<g class="vz-x" visibility="hidden"><line y1="${T}" y2="${T + ph}" stroke="#A9A6B4"/><circle r="4" fill="${C1}" stroke="#fff" stroke-width="2"/><circle r="4" fill="${C2}" stroke="#fff" stroke-width="2"/></g></svg>`, X, Y };
  }
  function tip(html, x, y) { // html is built from numbers and our own labels only
    let t = document.getElementById('vz-tip'); if (!t) { t = document.createElement('div'); t.id = 'vz-tip'; document.body.appendChild(t); }
    if (!html) { t.style.display = 'none'; return; }
    t.replaceChildren(...html); t.style.display = 'block';
    t.style.left = Math.max(8, Math.min(innerWidth - t.offsetWidth - 8, x + 14)) + 'px'; t.style.top = Math.max(8, y - t.offsetHeight - 10) + 'px';
  }
  const row = (value, label, color) => { const d = document.createElement('div'), b = document.createElement('b'); if (color) { const k = document.createElement('i'); k.style.background = color; d.append(k); } b.textContent = value; d.append(b, ' ' + label); return d; };
  function drawChart() {
    const box = document.getElementById('vz-chart'); if (!box || !data) return;
    const c = chart(Math.max(280, box.clientWidth)), s = data.series; box.innerHTML = c.svg;
    const svg = box.firstChild, x = svg.querySelector('.vz-x');
    svg.addEventListener('pointermove', ev => {
      if (!s.length) return;
      const px = ev.clientX - svg.getBoundingClientRect().left; let i = 0; s.forEach((_, j) => { if (Math.abs(c.X(j) - px) < Math.abs(c.X(i) - px)) i = j; });
      x.setAttribute('visibility', 'visible'); const [l, a, b] = x.children; l.setAttribute('x1', c.X(i)); l.setAttribute('x2', c.X(i));
      a.setAttribute('cx', c.X(i)); a.setAttribute('cy', c.Y(s[i].visitors)); b.setAttribute('cx', c.X(i)); b.setAttribute('cy', c.Y(s[i].designers));
      const h = document.createElement('div'); h.className = 'h'; h.textContent = slot(s[i].at, data.unit, true);
      tip([h, row(num(s[i].visitors), 'visitors', C1), row(num(s[i].designers), 'started a design', C2)], ev.clientX, ev.clientY);
    });
    svg.addEventListener('pointerleave', () => { x.setAttribute('visibility', 'hidden'); tip(null); });
  }

  /* ---------- the page ---------- */
  function body() {
    if (error) return `<div class="panel2 empty-state"><h3>Can't load the numbers</h3><p class="muted">${e(error)}</p></div>`;
    if (!data) return '<div class="panel2"><p class="muted">Adding up the numbers…</p></div>';
    const t = data.totals, a = data.actions;
    if (!data.since) return `<div class="panel2 empty-state"><h3>No visits counted yet</h3><p class="muted">Counting starts the first time someone opens ${e(H.SITE().replace(/^https?:\/\//, ''))}. Open it on your phone to try it, then come back here.</p></div>`;
    const steps = [['Visited the website', t.visitors], ['Opened the design tool', t.opened], ['Started a design', t.started], ['Kept or sent the design', t.finished], ['Sent it to us', t.toolSent]];
    const act = ks => ks.map(k => [ACTS[k], a[k] || 0]);
    const ch = data.choices, named = (k, f) => (ch[k] || []).slice(0, 5).map(x => [f(x.name), x.n]);
    const cols = (c, k) => JPF.colorName(c, k);
    const codes = data.areas.filter(x => POSTAL.test(x.area) && (x.sent || x.won || x.started)).map(x => x.area);
    const areaNote = x => Object.keys(x.how).sort((p, q) => x.how[q] - x.how[p]).map(k => HOW[k]).join(', ');
    const AREA = ['Area', 'Visitors', 'Designed', 'Kept', 'Sent', 'Won'];
    const areaRows = data.areas.map(x => [`<b>${e(x.area)}</b><div class="src">${areaNote(x)}</div>`, num(x.visitors), num(x.started), num(x.kept), num(x.sent), num(x.won)]);
    return `<div class="kpis vz-kpis">
      ${kpi('Visitors', 'visitors', `${num(data.newVisitors)} here for the first time`)}
      ${kpi('Started a design', 'started', `${pct(t.started, t.visitors)} of visitors`)}
      ${kpi('Kept their design', 'kept', 'downloaded, saved or sent to themselves')}
      ${kpi('Sent us a request', 'sent', `${num(t.sentDesign)} with a shed design`)}
      ${kpi('Tapped to contact', 'tapped', `${num(a.call)} calls · ${num(a.wa_chat)} WhatsApp · ${num(a.email)} email`)}
    </div>
    <div class="cols">
      <div class="panel2"><h3>Visitors over time <span class="vz-key"><i style="background:${C1}"></i>Visitors <i style="background:${C2}"></i>Started a design</span></h3>
        <div id="vz-chart"></div>
        <p class="src">${num(data.visits)} visits, ${data.perVisit} pages and ${dur(data.secPerVisit)} each on average.</p>
        <details class="vz-d"><summary>Show as a table</summary>${table([{ hour: 'Hour', day: 'Day', week: 'Week', month: 'Month' }[data.unit], 'Visitors', 'Started a design'], data.series.slice().reverse().map(x => [slot(x.at, data.unit, true), num(x.visitors), num(x.designers)]))}</details></div>
      <div class="panel2"><h3>From visit to request</h3>
        <ol class="vz-steps">${steps.map(([n, v], i) => `<li><div><span>${n}</span><b>${num(v)}</b></div><div class="bar"><i style="width:${t.visitors ? v / t.visitors * 100 : 0}%"></i></div>${i ? `<small>${steps[i - 1][1] ? `${pct(v, steps[i - 1][1])} of the step before` : ''}</small>` : ''}</li>`).join('')}</ol>
        <p class="src">Design tool only. Requests sent without a design are in the total above.</p></div>
    </div>
    <div class="cols vz-half">
      <div class="panel2"><h3>Kept the design for themselves</h3>${bars(act(['picture', 'wa_self', 'save', 'link']), t.visitors)}</div>
      <div class="panel2"><h3>Sent a request to us</h3>${bars(act(['quote', 'wa_us']), t.visitors)}<p class="src">People, not clicks. One person can be in more than one row. WhatsApp counts when it opens with the message ready.</p></div>
    </div>
    <div class="panel2"><h3>Areas to aim ads at ${codes.length ? '<button class="btn btn-ghost btn-sm" data-vz="copy">Copy postal areas</button>' : ''}</h3>
      ${table(AREA, areaRows.slice(0, 12))}
      ${areaRows.length > 12 ? `<details class="vz-d"><summary>Show ${areaRows.length - 12} more areas</summary>${table(AREA, areaRows.slice(12))}</details>` : ''}
      <p class="src">An area like R3C is the first three characters of a postal code, which Google Ads can target. The grey words say how we know. Trust "typed" most, but most visitors never type one, so compare areas by requests and kits won, not by visitors. "Google ad" is where Google says the ad was tapped. "Guess" comes from the internet connection: it only gives a town and is often wrong for phones. Wait for a few requests from an area before you spend more there. Won counts leads you marked Won.${data.cityOn ? '' : ' Town guesses are off until "Add visitor location headers" is turned on in Cloudflare.'}</p></div>
    <div class="cols">
      <div class="panel2"><h3>How they found us</h3>${table(['Source', 'Visitors', 'Designed', 'Sent request'], data.sources.map(x => [`<b>${e(x.src)}</b>`, num(x.visitors), cnt(x.started, x.visitors), cnt(x.sent, x.visitors)]))}
        ${data.campaigns.length ? `<h4 class="vz-h4">By ad campaign</h4>${table(['Campaign', 'Visitors', 'Designed', 'Sent request'], data.campaigns.map(x => [`<b>${e(x.cmp)}</b><div class="src">${e([x.src, x.ad].filter(Boolean).join(' · '))}</div>`, num(x.visitors), cnt(x.started, x.visitors), cnt(x.sent, x.visitors)]))}` : ''}
        <p class="src">"Direct" means they typed the address or used a link we can't trace. Someone who came from an ad stays under that ad for 90 days.</p></div>
      <div><div class="panel2"><h3>What they use</h3>${bars(data.devices.map(x => [DEV[x.dev], x.visitors]).sort((p, q) => q[1] - p[1]), t.visitors, 'Nothing yet.')}</div>
        <div class="panel2"><h3>Pages they open</h3>${bars(data.pages.map(x => [PAGES[x.name] || x.name, x.n]).sort((p, q) => q[1] - p[1]).slice(0, 8), t.visitors, 'Nothing yet.')}</div>
        ${data.kits.length ? `<div class="panel2"><h3>Kits they looked at</h3>${bars(data.kits.map(x => [x.name, x.n]), t.visitors)}</div>` : ''}</div>
    </div>
    <div class="panel2"><h3>What people choose <span class="src">from ${num(data.designs)} finished design${data.designs === 1 ? '' : 's'}</span></h3>
      ${data.designs ? `<div class="vz-choices">${[['Style', named('style', k => (JPF.STYLES[k] || {}).name || k)], ['Length', named('depth', k => `8 × ${k} ft`)], ['Walls', named('wall', k => cols('walls', k))], ['Trim', named('trim', k => cols('trim', k))], ['Roof', named('roof', k => cols('roof', k))], ['Door', named('door', k => (JPF.DOOR_NAMES[k] || k).replace(' (Z-brace)', ''))], ['Extras', named('extras', k => EXTRAS[k] || k)], ['Delivery', named('tier', k => TIERS[k] || k)]].map(([n, r]) => `<div><h4>${n}</h4>${bars(r, data.designs, 'None picked.')}</div>`).join('')}</div>` : '<p class="muted vz-none">Shows up once someone keeps or sends a design.</p>'}</div>
    ${data.recent.length ? `<div class="panel2"><h3>Latest designs</h3><div class="vz-recent">${data.recent.map(x => `<a target="_blank" rel="noopener" href="${e(H.SITE())}/design.html?${e(new URLSearchParams(Object.entries(x.d).map(([k, v]) => [k, v === true ? 1 : v])))}"><div class="pic">${H.thumb(x.d)}</div><b>${e((JPF.STYLES[x.d.style] || {}).name || x.d.style)} ${x.d.width}×${x.d.depth}</b><span>${x.acts.map(k => ACTS[k]).join(', ')}</span><small>${[H.rel(x.at), x.src, x.area].filter(Boolean).map(e).join(' · ')}</small></a>`).join('')}</div></div>` : ''}
    <p class="src vz-foot">Counting since ${day(data.since, { month: 'long', day: 'numeric', year: 'numeric' })}. A visitor is one browser, so the same person on a phone and a computer counts twice. No names or phone numbers are kept here; those are only in Leads. <a href="${e(H.SITE())}/?count=off" target="_blank" rel="noopener">Don't count my own visits</a> (open it once on each device you use).</p>`;
  }
  function paint() {
    const el = document.getElementById('vz'); if (!el) return;
    el.innerHTML = body(); el.classList.remove('busy'); drawChart();
    document.querySelectorAll('[data-vz-range]').forEach(b => { b.classList.toggle('on', b.dataset.vzRange === range); b.setAttribute('aria-pressed', b.dataset.vzRange === range); });
  }
  async function load() {
    const me = ++ask, el = document.getElementById('vz'); if (el) el.classList.add('busy');
    try { const j = await Store.api('metrics.php?range=' + range); if (me !== ask) return; data = j; error = ''; }
    catch (er) { if (me !== ask) return; error = er.message; }
    paint();
  }
  addEventListener('resize', drawChart);
  addEventListener('hashchange', () => tip(null));

  global.Visitors = {
    view: () => `<div class="view-head"><div><h1>Website visitors</h1><p>Who comes to the website, what they design, and what they send you.</p></div><div class="acts"><div class="seg" role="group" aria-label="Period">${RANGES.map(([k, n]) => `<button data-vz-range="${k}" class="${k === range ? 'on' : ''}">${n}</button>`).join('')}</div></div></div><div id="vz"></div>`,
    after(helpers) {
      H = helpers; paint(); load();
      document.querySelectorAll('[data-vz-range]').forEach(b => b.addEventListener('click', () => { range = b.dataset.vzRange; document.querySelectorAll('[data-vz-range]').forEach(x => x.classList.toggle('on', x === b)); load(); }));
      const el = document.getElementById('vz');
      el.addEventListener('click', ev => {
        if (!ev.target.closest('[data-vz=copy]')) return;
        const list = data.areas.filter(x => POSTAL.test(x.area) && (x.sent || x.won || x.started)).map(x => x.area).join('\n');
        navigator.clipboard.writeText(list).then(() => toast('Copied. In Google Ads, paste them under Locations > Advanced search > Add locations in bulk.'), () => toast('Your browser blocked copying.'));
      });
      const show = ev => { const r = ev.target.closest('[data-tip]'); if (!r) { if (!ev.target.closest('svg')) tip(null); return; } const [l, v] = r.dataset.tip.split('|'), b = r.getBoundingClientRect(); tip([row(v, l)], ev.clientX || b.left, ev.clientY || b.top); };
      el.addEventListener('pointermove', show); el.addEventListener('focusin', show); el.addEventListener('focusout', () => tip(null)); el.addEventListener('pointerleave', () => tip(null));
    }
  };
})(window);
