/* Shedify CRM data store.
   Everything Pete manages is kept on the server (api/state.php) and loaded once
   after sign-in. Changes save automatically a moment after they are made.
   New quote requests from shedifykits.com are filed into Leads by the server. */
(function (global) {
  
  const day = 864e5;
  const iso = d => new Date(d).toISOString();
  const ago = n => iso(Date.now() - n * day);
  const ahead = n => iso(Date.now() + n * day);

  const STAGES = ['Deposit received', 'Materials ordered', 'Cutting & labelling', 'Bundled & wrapped', 'Delivery scheduled', 'Delivered', 'Assembled'];

  function sample() {
    const leads = [
      { id: 'L-1042', name: 'Darren Klassen', email: 'darren.k@example.com', phone: '(204) 555-0142', town: 'Steinbach, MB', km: 62, source: 'Facebook Marketplace', status: 'new', interest: 'The Prairie 8×10', value: 3755, created: ago(0.2), notes: [{ at: ago(0.2), text: 'Asked if we deliver Saturdays. Wants to build with his 14-year-old.' }] },
      { id: 'L-1041', name: 'Melissa Thiessen', email: 'mthiessen@example.com', phone: '(204) 555-0188', town: 'Niverville, MB', km: 38, source: 'Website configurator', status: 'new', interest: 'Custom Cottage 10×14', value: 7420, created: ago(1), design: { style: 'cottage', width: 10, depth: 14, wall: 'sage', trim: 'white', roof: 'charcoal', door: 'double', sideWindows: 2, frontWindows: true, shutters: true }, notes: [] },
      { id: 'L-1040', name: 'Ray Dueck', email: 'ray.dueck@example.com', phone: '(204) 555-0119', town: 'Winkler, MB', km: 118, source: 'Google Ads', status: 'contacted', interest: 'The Tradesman 12×16', value: 9213, created: ago(3), notes: [{ at: ago(2), text: 'Called. Wants a quote with assembly. Site is level gravel.' }] },
      { id: 'L-1039', name: 'Priya Natarajan', email: 'priya.n@example.com', phone: '(204) 555-0177', town: 'Winnipeg (St. Vital)', km: 12, source: 'Referral', status: 'quoted', interest: 'The Crescent Studio 10×12', value: 6755, created: ago(6), notes: [{ at: ago(5), text: 'Home office. Asked about insulation upgrade. Quote Q-2207 sent.' }] },
      { id: 'L-1038', name: 'Tom & Josh Penner', email: 'tpenner@example.com', phone: '(204) 555-0103', town: 'Morden, MB', km: 112, source: 'Facebook Marketplace', status: 'contacted', interest: 'The Red River 10×16', value: 7980, created: ago(7), notes: [{ at: ago(6), text: 'Father/son, Josh is 17. Wants to pick up kit themselves.' }] },
      { id: 'L-1037', name: 'Angela Friesen', email: 'afriesen@example.com', phone: '(204) 555-0165', town: 'Altona, MB', km: 101, source: 'Kijiji', status: 'quoted', interest: 'The Homestead 10×12', value: 5320, created: ago(9), notes: [] },
      { id: 'L-1036', name: 'Kevin Bergen', email: 'kbergen@example.com', phone: '(204) 555-0131', town: 'Selkirk, MB', km: 34, source: 'Google Ads', status: 'won', interest: 'The Foreman 12×20', value: 12255, created: ago(16), notes: [] },
      { id: 'L-1035', name: 'Sarah Unger', email: 'sunger@example.com', phone: '(204) 555-0150', town: 'Stonewall, MB', km: 33, source: 'Website configurator', status: 'lost', interest: 'Custom Barn 8×12', value: 5100, created: ago(21), notes: [{ at: ago(14), text: 'Went with a pre-built from a lot. Price.' }] },
      { id: 'L-1034', name: 'Bill Hiebert', email: 'bhiebert@example.com', phone: '(204) 555-0193', town: 'Oak Bluff, MB', km: 20, source: 'Walk-in / phone', status: 'new', interest: 'The Starter 6×8', value: 2390, created: ago(0.6), notes: [] }
    ];
    const customers = [
      { id: 'C-301', name: 'Kevin Bergen', email: 'kbergen@example.com', phone: '(204) 555-0131', town: 'Selkirk, MB', km: 34, model: 'The Foreman 12×20 (Navy / White, Galvalume roof)', design: { style: 'workshop', width: 12, depth: 20, wall: 'navy', trim: 'white', roof: 'galv', door: 'garage', sideWindows: 3 }, total: 12255, deposit: 3700, paid: 3700, stage: 2, tier: 'Delivered + handyman assembly', since: ago(14), updates: [
        { at: ago(14), stage: 0, text: 'Thanks Kevin! Deposit received and your Foreman is booked into the shop schedule.' },
        { at: ago(9), stage: 1, text: 'Lumber, SmartSide panels and your roll-up door are ordered from the yard. Door arrives next week.' },
        { at: ago(2), stage: 2, text: 'Floor and wall framing members are cut and labelled. Here is your floor system laid out in the shop.', photo: true }
      ] },
      { id: 'C-300', name: 'Leanne & Mark Wiebe', email: 'wiebe.family@example.com', phone: '(204) 555-0126', town: 'Ste. Anne, MB', km: 48, model: 'The Prairie 8×10 (Barn Red / White)', design: { style: 'gable', width: 8, depth: 10, wall: 'barnred', trim: 'white', roof: 'charcoal', door: 'double', sideWindows: 1 }, total: 3755, deposit: 1130, paid: 1130, stage: 4, tier: 'Kit + trailer delivery', since: ago(20), updates: [
        { at: ago(20), stage: 0, text: 'Deposit received. Thanks for choosing Shedify!' },
        { at: ago(17), stage: 1, text: 'Materials ordered.' },
        { at: ago(11), stage: 2, text: 'Every piece cut and labelled to match your build guide.' },
        { at: ago(6), stage: 3, text: 'Your kit is bundled and wrapped. Ready to roll!', photo: true },
        { at: ago(4), stage: 4, text: 'Delivery booked for Saturday morning. Please make sure the trailer can back up to the pad.' }
      ] },
      { id: 'C-299', name: 'Gord Reimer', email: 'greimer@example.com', phone: '(204) 555-0108', town: 'Landmark, MB', km: 40, model: 'The Red River 10×16 (Barn Red / White)', design: { style: 'barn', width: 10, depth: 16, wall: 'barnred', trim: 'white', roof: 'weathered', door: 'barn', sideWindows: 2, loft: true }, total: 7980, deposit: 2400, paid: 7980, stage: 6, tier: 'Kit + trailer delivery', since: ago(45), updates: [
        { at: ago(45), stage: 0, text: 'Deposit received.' }, { at: ago(40), stage: 1, text: 'Materials ordered.' }, { at: ago(33), stage: 2, text: 'Cut and labelled.' }, { at: ago(28), stage: 3, text: 'Bundled.' }, { at: ago(26), stage: 4, text: 'Delivery booked.' }, { at: ago(22), stage: 5, text: 'Delivered and unloaded.' },
        { at: ago(15), stage: 6, text: 'Gord and his grandson finished it in two weekends. Great job, gentlemen!', photo: true }
      ] },
      { id: 'C-298', name: 'Anita Loewen', email: 'aloewen@example.com', phone: '(204) 555-0172', town: 'Lorette, MB', km: 26, model: 'The Birchwood 8×12 (Wheat Cream / Navy)', design: { style: 'cottage', width: 8, depth: 12, wall: 'cream', trim: 'navy', roof: 'weathered', door: 'single', sideWindows: 1, frontWindows: true, shutters: true }, total: 4910, deposit: 1480, paid: 1480, stage: 1, tier: 'Delivered + handyman assembly', since: ago(5), updates: [
        { at: ago(5), stage: 0, text: 'Deposit received. Thank you Anita!' }, { at: ago(3), stage: 1, text: 'Materials ordered. Your cottage windows are on the way.' }
      ] }
    ];
    const quotes = [
      { id: 'Q-2208', name: 'Ray Dueck', model: 'The Tradesman 12×16', design: { style: 'workshop', width: 12, depth: 16, wall: 'pewter', trim: 'white', roof: 'charcoal', door: 'garage', sideWindows: 2, workbench: true, tier: 'assembled', km: 118 }, status: 'draft', created: ago(1) },
      { id: 'Q-2207', name: 'Priya Natarajan', model: 'The Crescent Studio 10×12', design: { style: 'modern', width: 10, depth: 12, wall: 'cedar', trim: 'black', roof: 'navymetal', door: 'double', sideWindows: 1, floorUpgrade: true, tier: 'delivered', km: 12 }, status: 'sent', created: ago(5), expires: ahead(25) },
      { id: 'Q-2206', name: 'Angela Friesen', model: 'The Homestead 10×12', design: { style: 'gable', width: 10, depth: 12, wall: 'charcoal', trim: 'white', roof: 'black', door: 'double', sideWindows: 2, ramp: true, tier: 'delivered', km: 101 }, status: 'sent', created: ago(8), expires: ahead(22) },
      { id: 'Q-2205', name: 'Kevin Bergen', model: 'The Foreman 12×20', design: { style: 'workshop', width: 12, depth: 20, wall: 'navy', trim: 'white', roof: 'galv', door: 'garage', sideWindows: 3, workbench: true, shelving: true, tier: 'assembled', km: 34 }, status: 'accepted', created: ago(15) }
    ];
    const inventory = [
      { sku: 'LUM-2408', name: '2×4×8 SPF stud', unit: 'pcs', onHand: 410, reorderAt: 300, perShed: 60, supplier: 'Local lumber yard' },
      { sku: 'LUM-2410', name: '2×4×10 SPF', unit: 'pcs', onHand: 120, reorderAt: 150, perShed: 24, supplier: 'Local lumber yard' },
      { sku: 'LUM-PT26', name: '2×6×12 treated (floor joists)', unit: 'pcs', onHand: 88, reorderAt: 60, perShed: 14, supplier: 'Local lumber yard' },
      { sku: 'LUM-PT44', name: '4×4×12 treated skid', unit: 'pcs', onHand: 18, reorderAt: 24, perShed: 3, supplier: 'Local lumber yard' },
      { sku: 'SID-LP48', name: '4×8 LP SmartSide panel', unit: 'sheets', onHand: 96, reorderAt: 80, perShed: 16, supplier: 'Building supply' },
      { sku: 'SHT-OSB34', name: '3/4" T&G floor sheathing', unit: 'sheets', onHand: 40, reorderAt: 30, perShed: 5, supplier: 'Building supply' },
      { sku: 'SHT-OSB716', name: '7/16" roof sheathing', unit: 'sheets', onHand: 52, reorderAt: 40, perShed: 8, supplier: 'Building supply' },
      { sku: 'RF-SHGL', name: 'Architectural shingles', unit: 'bundles', onHand: 64, reorderAt: 60, perShed: 12, supplier: 'Roofing supplier' },
      { sku: 'RF-METAL', name: 'Metal roof panels (per shed)', unit: 'sets', onHand: 2, reorderAt: 2, perShed: 1, supplier: 'Metal supplier' },
      { sku: 'HW-HINGE', name: 'Heavy T-hinges', unit: 'pairs', onHand: 26, reorderAt: 20, perShed: 3, supplier: 'Hardware' },
      { sku: 'HW-FAST', name: 'Fastener pack (nails & screws)', unit: 'packs', onHand: 9, reorderAt: 10, perShed: 1, supplier: 'Hardware' },
      { sku: 'WIN-TT', name: 'Shed window 24×36', unit: 'pcs', onHand: 14, reorderAt: 10, perShed: 2, supplier: 'Window supplier' },
      { sku: 'DR-ROLL9', name: '9×7 roll-up door', unit: 'pcs', onHand: 1, reorderAt: 2, perShed: 0, supplier: 'Door supplier' },
      { sku: 'PKG-WRAP', name: 'Bundle wrap + strapping', unit: 'kits', onHand: 12, reorderAt: 6, perShed: 1, supplier: 'Packaging' }
    ];
    const deliveries = [
      { id: 'D-118', customerId: 'C-300', name: 'Leanne & Mark Wiebe', town: 'Ste. Anne, MB', km: 48, date: ahead(3), window: '8:00–10:00 AM', trailer: '20 ft flatbed', status: 'scheduled', notes: 'Gravel pad ready. Back-yard access through side gate (10 ft).', checklist: { strapped: true, guide: true, hardware: true, called: false } },
      { id: 'D-119', customerId: 'C-301', name: 'Kevin Bergen', town: 'Selkirk, MB', km: 34, date: ahead(12), window: 'TBC', trailer: '24 ft flatbed', status: 'tentative', notes: 'Large kit. Bring 2nd helper for unloading. Handyman: Dale.', checklist: { strapped: false, guide: false, hardware: false, called: false } },
      { id: 'D-117', customerId: 'C-299', name: 'Gord Reimer', town: 'Landmark, MB', km: 40, date: ago(22), window: '9:00 AM', trailer: '20 ft flatbed', status: 'delivered', notes: 'Delivered, signed off.', checklist: { strapped: true, guide: true, hardware: true, called: true } }
    ];
    const issues = [
      { id: 'N-10', month: '2026-10', title: 'Skids or gravel pad? Picking a foundation', subject: 'The #1 thing that makes a shed last 30 years', preheader: 'Hint: it happens before the first board goes up.', status: 'sent', sendDate: '2026-10-06', stats: { sent: 212, opens: 118, clicks: 31 }, sections: [
        { h: 'Why the base matters most', body: 'A shed is only as straight as what it sits on. A level, well-drained base keeps doors swinging true and stops rot before it starts.' },
        { h: 'Pete Fehr\'s pick: compacted gravel pad', body: 'Dig out 4–6", lay landscape fabric, then fill with 3/4" clear gravel and compact it. Make the pad 1 ft bigger than the shed on every side.' },
        { h: 'Father & son job', body: 'Squaring the pad is the perfect first job together: measure the diagonals. When they match, you\'re square.' }
      ] },
      { id: 'N-11', month: '2026-11', title: 'Get your shed ready for a prairie winter', subject: '5 jobs to do before the snow flies', preheader: 'A Saturday morning now saves a spring repair.', status: 'sent', sendDate: '2026-11-03', stats: { sent: 236, opens: 141, clicks: 44 }, sections: [
        { h: '1. Check the door and hinges', body: 'Tighten hinge screws and add a drop of oil. A door that sags in fall will drag on ice in January.' },
        { h: '2. Clear the roof line', body: 'Trim branches that hang over the roof. Snow and ice slide off faster on a clean roof.' },
        { h: '3. Store gas cans smartly', body: 'Keep fuel off the floor on a shelf, away from the door, with the cap tight.' },
        { h: '4. Leave the vents open', body: 'Gable vents let moisture out. Closing them traps condensation and causes frost on the inside.' },
        { h: '5. Plan your spring build', body: 'Winter is when Pete Fehr books spring deliveries. Reply to this email to hold a spot.' }
      ] },
      { id: 'N-12', month: '2026-12', title: 'Snow load 101: keep your roof happy', subject: 'How much snow can your shed roof take?', preheader: 'Plus: the 10-minute roof rake trick.', status: 'scheduled', sendDate: '2026-12-08', stats: null, sections: [
        { h: 'What snow load means', body: 'Fresh snow is light, but wet spring snow can weigh 3× more. Our roofs are framed for Manitoba snow loads, but big drifts on one side are worth clearing.' },
        { h: 'The roof rake trick', body: 'Pull snow down from the eave in strips. Never climb on a snowy shed roof.' },
        { h: 'Holiday gift idea', body: 'A Shedify gift card toward a spring shed kit. A build day together is a gift that lasts.' }
      ] },
      { id: 'N-13', month: '2027-01', title: 'Plan your spring build: spot, permit and size', subject: 'Before you buy: 4 questions to answer', preheader: 'Where it goes, how big, and whether you need a permit.', status: 'draft', sendDate: '2027-01-05', stats: null, sections: [
        { h: 'Pick the spot', body: 'Flat, good drainage, and room for the trailer to get close. Leave 3 ft around the shed for maintenance.' },
        { h: 'Check your municipality', body: 'Many RMs don\'t need a permit for small sheds, but setbacks still apply. Call your municipal office first.' },
        { h: 'Size up, not down', body: 'Most customers wish they had gone one size bigger. Lay out the footprint with string to picture it.' }
      ] },
      { id: 'N-14', month: '2027-02', title: 'Father & son build day: tools and game plan', subject: 'Your build-day checklist (print this)', preheader: 'Everything you need for a smooth first weekend.', status: 'draft', sendDate: '2027-02-02', stats: null, sections: [
        { h: 'The tool list', body: 'Circular saw, drill/driver, framing hammer, 4 ft level, tape, speed square, chalk line, step ladder, and two pairs of gloves.' },
        { h: 'Saturday plan', body: 'Morning: floor deck. Afternoon: stand the walls. Pizza break is mandatory.' },
        { h: 'Sunday plan', body: 'Roof trusses, sheathing and shingles. Doors and trim last. Take a photo together and send it to Pete Fehr!' }
      ] }
    ];
    const first = ['Dave', 'Karen', 'Jason', 'Linda', 'Mike', 'Heidi', 'Ron', 'Cheryl', 'Paul', 'Tina', 'Ed', 'Jenna', 'Abe', 'Marlene', 'Curtis', 'Wendy', 'Neil', 'Brenda', 'Joel', 'Rita'];
    const last = ['Penner', 'Friesen', 'Dyck', 'Klassen', 'Wiebe', 'Enns', 'Thiessen', 'Martens', 'Hildebrand', 'Unrau'];
    const srcs = ['Website footer', 'Configurator', 'Facebook', 'Customer', 'Website footer'];
    const subscribers = first.map((f, i) => ({ email: `${f.toLowerCase()}.${last[i % 10].toLowerCase()}@example.com`, name: `${f} ${last[i % 10]}`, source: srcs[i % 5], joined: ago(3 + i * 4), status: i === 7 ? 'unsubscribed' : 'active' }));
    const handymen = [
      { name: 'Dale Martens', area: 'Selkirk / Interlake', rate: '$45/hr', rating: 4.9, jobs: 7, phone: '(204) 555-0161', status: 'Available' },
      { name: 'Corey Enns', area: 'Steinbach / SE Manitoba', rate: '$50/hr', rating: 4.8, jobs: 5, phone: '(204) 555-0137', status: 'Booked until Jan 12' },
      { name: 'Luis Ortega', area: 'Winnipeg', rate: '$55/hr', rating: 4.7, jobs: 3, phone: '(204) 555-0184', status: 'Available' },
      { name: 'Hank Dyck', area: 'Winkler / Morden', rate: '$45/hr', rating: 5.0, jobs: 2, phone: '(204) 555-0115', status: 'Available' }
    ];
    const activity = [
      { at: ago(0.2), text: 'New lead from Facebook Marketplace: Darren Klassen (The Prairie)' },
      { at: ago(0.6), text: 'Walk-in / phone lead: Bill Hiebert (The Starter)' },
      { at: ago(1), text: 'Configurator quote request: Melissa Thiessen (Custom Cottage 10×14)' },
      { at: ago(2), text: 'Progress update sent to Kevin Bergen: Cutting & labelling' },
      { at: ago(4), text: 'Delivery booked: Wiebe family, Ste. Anne' }
    ];
    return { leads, customers, quotes, inventory, deliveries, issues, subscribers, handymen, activity, priceOverrides: {}, costing: global.JPF && JPF.COSTING_DEFAULT ? JSON.parse(JSON.stringify(JPF.COSTING_DEFAULT)) : null, settings: defaultSettings() };
  }

  const clone = o => JSON.parse(JSON.stringify(o));
  function defaultSettings() { return { business: 'Shedify', owner: 'Pete Fehr', phone: '431-887-2755', email: 'jake@shedifykits.com', base: 'Winnipeg, Selkirk, Stonewall, Steinbach and the Interlake', freeKm: 50, perKm: 2.6, whatsapp: '14318872755', notifyEmail: 'jake@shedifykits.com', siteUrl: (global.SHEDIFY_CRM && SHEDIFY_CRM.SITE_URL) || 'https://shedifykits.com', sendDay: 'First Tuesday of the month, 7:00 AM' }; }
  /* A clean start: Pete's materials list, settings and the email drafts, no sample people. */
  function empty() {
    const s = sample();
    return { leads: [], customers: [], quotes: [], inventory: [], deliveries: [], issues: s.issues.filter(i => i.status !== 'sent').map(i => Object.assign(i, { status: 'draft', stats: null })), subscribers: [], handymen: [], activity: [{ at: new Date().toISOString(), text: 'CRM set up. Welcome to Shedify!' }], priceOverrides: {}, costing: s.costing, settings: s.settings };
  }
  const SAMPLE_KEYS = ['leads', 'customers', 'quotes', 'deliveries', 'subscribers', 'handymen'];

  const API = 'api/';
  async function call(path, opts) {
    opts = opts || {};
    const res = await fetch(API + path, { method: opts.method || 'GET', credentials: 'same-origin', cache: 'no-store', headers: { 'X-Shedify': '1', 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined });
    let j = {}; try { j = await res.json(); } catch (e) {}
    if (!res.ok) { const err = new Error(j.error || ('Error ' + res.status)); err.status = res.status; err.data = j; throw err; }
    return j;
  }

  let mem = null, rev = 0, timer = null, saving = null, dirty = false, failCount = 0;
  const listeners = { status: [], replaced: [] };
  const emit = (k, v) => listeners[k].forEach(f => { try { f(v); } catch (e) { console.error(e); } });
  function setStatus(s) { Store.status = s; emit('status', s); }

  function migrate() {
    if ((!mem.costing || !mem.costing.materials) && global.JPF && JPF.COSTING_DEFAULT) mem.costing = clone(JPF.COSTING_DEFAULT);
    mem.settings = Object.assign(defaultSettings(), mem.settings || {});
    ['leads', 'customers', 'quotes', 'inventory', 'deliveries', 'issues', 'subscribers', 'handymen', 'activity'].forEach(k => { if (!Array.isArray(mem[k])) mem[k] = []; });
    mem.leads.forEach(l => { if (!Array.isArray(l.notes)) l.notes = []; });
    if (!mem.priceOverrides) mem.priceOverrides = {};
    if (!mem.v13) upgrade13();
  }

  /* Once, for v1.3: real contact details in place of the samples, Pete Fehr's name, the new kit sizes and optional door glass. */
  function upgrade13() {
    const st = mem.settings, d = defaultSettings();
    const old = { owner: ['Peter Fehr', 'Peter'], phone: ['(204) 555-0100', ''], email: ['hello@shedifykits.com', ''], base: ['Southern Manitoba', ''], whatsapp: ['12045550100', ''], notifyEmail: [''] };
    Object.keys(old).forEach(k => { if (old[k].includes(String(st[k] || '').trim())) st[k] = d[k]; });
    const name = v => typeof v === 'string' ? v.replace(/\bPeter( Fehr)?\b/g, 'Pete Fehr') : v;
    mem.issues.filter(i => i.status !== 'sent').forEach(i => { ['title', 'subject', 'preheader'].forEach(k => { i[k] = name(i[k]); }); (i.sections || []).forEach(x => { x.h = name(x.h); x.body = name(x.body); }); });
    mem.priceOverrides = {}; // hand-set prices were for the old kit sizes
    if (mem.costing && Array.isArray(mem.costing.materials) && !mem.costing.materials.some(m => m.basis === 'doorWindow')) {
      const m = JPF.COSTING_DEFAULT.materials.find(x => x.id === 'doorwin'); if (m) mem.costing.materials.push(clone(m));
    }
    // earlier designs always had glass in single doors and a window band on the Modern style: keep showing it
    ['leads', 'customers', 'quotes'].forEach(k => mem[k].forEach(x => { const c = x.design; if (c && c.doorWindow === undefined) { c.doorWindow = c.door === 'single'; c.clerestory = c.style === 'modern'; } }));
    mem.v13 = true;
  }

  async function flush() {
    if (saving) return saving;
    if (!dirty) return;
    dirty = false; setStatus('saving');
    const body = { rev, state: mem };
    saving = call('state.php', { method: 'PUT', body }).then(j => {
      rev = j.rev; failCount = 0; setStatus(dirty ? 'saving' : 'saved');
    }).catch(err => {
      if (err.status === 409 && err.data && err.data.state) {
        mem = err.data.state; rev = err.data.rev; migrate(); setStatus('saved');
        emit('replaced', 'This was just changed somewhere else, so the latest version is loaded. Please check your last change.');
      } else if (err.status === 401) { dirty = true; setStatus('signed-out'); emit('replaced', 'signed-out'); }
      else { dirty = true; failCount++; setStatus('offline'); setTimeout(() => flush(), Math.min(30000, 3000 * failCount)); }
    }).finally(() => { saving = null; if (dirty && Store.status === 'saving') flush(); });
    return saving;
  }

  const Store = {
    STAGES, status: 'saved',
    on(k, f) { listeners[k].push(f); },
    api: call,
    /* Load everything from the server. First run creates the starting data. */
    async init(opts) {
      const j = await call('state.php');
      if (j.state) { mem = j.state; rev = j.rev; migrate(); return { newLeads: j.newLeads || 0 }; }
      mem = opts && opts.sample ? sample() : empty(); migrate(); rev = j.rev || 0; dirty = true; await flush();
      const again = await call('state.php'); if (again.state) { mem = again.state; rev = again.rev; migrate(); }
      return { newLeads: again.newLeads || 0, created: true };
    },
    /* Every minute: anything new from the website? */
    async check() {
      if (dirty || saving) return 0;
      const c = await call('state.php?check=1');
      if (!c.inbox && c.rev === rev) return 0;
      const j = await call('state.php');
      if (dirty || saving) return 0;
      if (j.state) { mem = j.state; rev = j.rev; migrate(); }
      return j.newLeads || -1;
    },
    pending: () => dirty || !!saving,
    load() { return mem; },
    save() { dirty = true; setStatus('saving'); clearTimeout(timer); timer = setTimeout(flush, 500); },
    flush,
    get(k) { return mem ? mem[k] : undefined; },
    set(k, v) { mem[k] = v; Store.save(); },
    push(k, item, front = true) { const a = mem[k]; front ? a.unshift(item) : a.push(item); Store.save(); return item; },
    log(text) { mem.activity.unshift({ at: new Date().toISOString(), text }); mem.activity.length = Math.min(mem.activity.length, 300); Store.save(); },
    clearSample() { SAMPLE_KEYS.forEach(k => { mem[k] = []; }); mem.activity = [{ at: new Date().toISOString(), text: 'Sample data cleared.' }]; Store.save(); },
    loadSample() { const s = sample(); SAMPLE_KEYS.forEach(k => { mem[k] = s[k].concat(mem[k]); }); mem.inventory = s.inventory; mem.issues = s.issues; Store.save(); },
    nextId(prefix, k) { const nums = mem[k].map(x => parseInt(String(x.id).split('-')[1], 10)).filter(n => !isNaN(n)); return `${prefix}-${(Math.max(1000, ...nums) + 1)}`; },
    addLead(l) {
      const lead = Object.assign({ id: Store.nextId('L', 'leads'), status: 'new', created: new Date().toISOString(), notes: [] }, l);
      Store.push('leads', lead); Store.log(`New lead from ${lead.source}: ${lead.name} (${lead.interest})`); return lead;
    },
    addSubscriber(email, source) {
      const subs = mem.subscribers;
      if (!subs.find(s => s.email === email)) { subs.unshift({ email, name: '', source, joined: new Date().toISOString(), status: 'active' }); Store.save(); Store.log(`New newsletter subscriber: ${email}`); }
    }
  };
  global.addEventListener('beforeunload', e => { if (dirty || saving) { flush(); e.preventDefault(); e.returnValue = ''; } });
  global.Store = Store;
})(window);
