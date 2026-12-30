/* Shedify CRM: materials list and automatic quoting (owner only, never on the public website).
   Pete keeps one list of materials: what each costs and how much a shed uses,
   e.g. "1 sheet per 32 sq ft of floor". Every design a customer submits is
   measured (floor, walls, roof, windows, doors, extras) and priced from that list.
   Needs shedcore.js (JPF.measure) loaded first. */
(function (global) {
  const JPF = global.JPF;


  /* What Pete can measure a material against. */
  JPF.BASES = {
    each: { label: 'shed', unit: 'shed' },
    floor: { label: 'sq ft of floor', unit: 'sq ft' },
    wall: { label: 'sq ft of wall', unit: 'sq ft' },
    roof: { label: 'sq ft of roof', unit: 'sq ft' },
    roofShingle: { label: 'sq ft of shingle roof', unit: 'sq ft' },
    roofMetal: { label: 'sq ft of metal roof', unit: 'sq ft' },
    perim: { label: 'ft around the shed', unit: 'ft' },
    length: { label: 'ft of shed length', unit: 'ft' },
    window: { label: 'window', unit: 'window' },
    shutters: { label: 'window with shutters', unit: 'window' },
    doorSingle: { label: 'single door', unit: 'door' },
    doorDouble: { label: 'double door', unit: 'door' },
    doorBarn: { label: 'barn door', unit: 'door' },
    doorGarage: { label: 'roll-up door', unit: 'door' },
    doorWindow: { label: 'window in a door', unit: 'window' },
    paint: { label: 'sq ft of painted wall', unit: 'sq ft' },
    floorUp: { label: 'sq ft of T&G floor upgrade', unit: 'sq ft' },
    loft: { label: 'sq ft of loft', unit: 'sq ft' },
    ramp: { label: 'ramp', unit: 'ramp' },
    shelving: { label: 'shelving package', unit: 'pkg' },
    workbench: { label: 'workbench', unit: 'bench' }
  };

  /* Placeholder costs (CAD) — Pete replaces these with his supplier prices. */
  const m = (id, name, unit, cost, qty, per, basis, waste, supplier, style) => ({ id, name, unit, cost, qty, per, basis, waste: waste || 0, supplier: supplier || '', style: style || 'all' });
  JPF.COSTING_DEFAULT = {
    materials: [
      m('skid', '4×4×12 treated skid', 'pcs', 24.5, 3, 12, 'length', 0, 'Lumber yard'),
      m('joist', '2×6×12 treated floor joist', 'pcs', 17.8, 3, 4, 'length', 0, 'Lumber yard'),
      m('floorply', '3/4" T&G floor sheathing 4×8', 'sheets', 62, 1, 32, 'floor', 8, 'Building supply'),
      m('stud', '2×4×8 SPF stud', 'pcs', 5.9, 3, 4, 'perim', 10, 'Lumber yard'),
      m('plate', '2×4×10 SPF plate', 'pcs', 7.6, 3, 10, 'perim', 5, 'Lumber yard'),
      m('rafter', '2×6×12 rafter', 'pcs', 13.4, 1, 1, 'length', 5, 'Lumber yard'),
      m('siding', 'LP SmartSide panel 4×8', 'sheets', 78, 1, 32, 'wall', 10, 'Building supply'),
      m('roofosb', '7/16" OSB roof sheathing 4×8', 'sheets', 21.5, 1, 32, 'roof', 8, 'Building supply'),
      m('underlay', 'Synthetic underlayment roll', 'rolls', 95, 1, 400, 'roof', 0, 'Roofing supplier'),
      m('shingle', 'Architectural shingles', 'bundles', 46, 3, 100, 'roofShingle', 10, 'Roofing supplier'),
      m('metal', 'Metal roofing (incl. screws)', 'sq ft', 3.4, 1, 1, 'roofMetal', 6, 'Metal supplier'),
      m('drip', 'Drip edge 10 ft', 'pcs', 9.5, 1, 10, 'perim', 0, 'Roofing supplier'),
      m('trim', '1×4×12 trim board (primed)', 'pcs', 16.5, 1, 6, 'perim', 5, 'Building supply'),
      m('window', 'Shed window 24×36', 'pcs', 118, 1, 1, 'window', 0, 'Window supplier'),
      m('shutter', 'Shutter pair', 'pairs', 38, 1, 1, 'shutters', 0, 'Building supply'),
      m('dsingle', 'Pre-hung single door', 'pcs', 285, 1, 1, 'doorSingle', 0, 'Door supplier'),
      m('ddouble', 'Double door hardware kit', 'kits', 96, 1, 1, 'doorDouble', 0, 'Hardware'),
      m('dbarn', 'Barn door hardware kit', 'kits', 138, 1, 1, 'doorBarn', 0, 'Hardware'),
      m('dgarage', '9×7 roll-up door', 'pcs', 980, 1, 1, 'doorGarage', 0, 'Door supplier'),
      m('doorwin', 'Window for a door', 'pcs', 65, 1, 1, 'doorWindow', 0, 'Window supplier'),
      m('fast', 'Nails, screws & connectors pack', 'packs', 85, 1, 1, 'each', 0, 'Hardware'),
      m('paint', 'Exterior paint (2 coats)', 'gallons', 64, 1, 175, 'paint', 0, 'Paint store'),
      m('tg', '3/4" T&G upgrade (difference)', 'sheets', 18, 1, 32, 'floorUp', 0, 'Building supply'),
      m('loftply', '5/8" loft plywood 4×8', 'sheets', 48, 1, 32, 'loft', 5, 'Building supply'),
      m('ramp', 'Ramp kit (treated 2×8, hardware)', 'kits', 145, 1, 1, 'ramp', 0, 'Lumber yard'),
      m('shelf', 'Shelving package', 'kits', 120, 1, 1, 'shelving', 0, 'Lumber yard'),
      m('bench', 'Workbench kit', 'kits', 170, 1, 1, 'workbench', 0, 'Lumber yard'),
      m('wrap', 'Bundle wrap, strapping & labels', 'kits', 42, 1, 1, 'each', 0, 'Packaging'),
      m('guide', 'Printed build guide', 'pcs', 12, 1, 1, 'each', 0, 'Printer')
    ],
    settings: {
      labourRate: 45,        // $/hour in the shop
      hoursBase: 4,          // cutting, labelling, bundling: fixed hours per kit
      hoursPerSqft: 0.06,    // plus hours per sq ft of floor
      markup: 30,            // % added on materials + labour
      freeKm: 50, perKm: 2.6,
      assemblyFlat: 450, assemblyPerSqft: 14,
      round: 5               // round the customer price up to the nearest $5
    }
  };

  const clone = o => JSON.parse(JSON.stringify(o));
  JPF.costBook = () => {
    const b = global.Store && global.Store.get('costing');
    return b && b.materials ? b : clone(JPF.COSTING_DEFAULT);
  };


  /* Quantity of one material for a design. */
  JPF.matQty = (mat, meas, style) => {
    if (mat.style && mat.style !== 'all' && mat.style !== style) return 0;
    const v = meas[mat.basis] || 0; if (!v || !mat.per) return 0;
    return Math.ceil((mat.qty * v / mat.per) * (1 + (mat.waste || 0) / 100) - 1e-9);
  };

  /* Full quote for a design: material takeoff, labour, markup, delivery, assembly. */
  JPF.quote = function (c, book) {
    book = book || JPF.costBook();
    const st = Object.assign({}, JPF.COSTING_DEFAULT.settings, book.settings || {});
    const meas = JPF.measure(c);
    const items = book.materials.map(mat => { const q = JPF.matQty(mat, meas, c.style); return { id: mat.id, name: mat.name, unit: mat.unit, qty: q, cost: +mat.cost, total: q * +mat.cost, supplier: mat.supplier }; }).filter(i => i.qty > 0);
    const materials = items.reduce((a, i) => a + i.total, 0);
    const hours = Math.round((st.hoursBase + st.hoursPerSqft * meas.floor) * 10) / 10;
    const labour = hours * st.labourRate;
    const cost = materials + labour;
    const markup = cost * st.markup / 100;
    const tier = c.tier || 'delivered';
    const km = +c.km || 0;
    const delivery = tier === 'kit' ? 0 : Math.max(0, km - st.freeKm) * st.perKm;
    const assembly = tier === 'assembled' ? st.assemblyFlat + st.assemblyPerSqft * meas.floor : 0;
    const raw = cost + markup + delivery + assembly;
    const r = st.round || 1, total = Math.ceil(raw / r) * r;
    const lines = [
      { label: 'Materials (' + items.length + ' items)', amt: Math.round(materials) },
      { label: `Shop labour (${hours} h × ${JPF.money(st.labourRate)})`, amt: Math.round(labour) },
      { label: `Markup (${st.markup}%)`, amt: Math.round(markup) }
    ];
    if (tier !== 'kit') lines.push({ label: delivery ? `Trailer delivery (${km} km)` : `Trailer delivery (free within ${st.freeKm} km)`, amt: Math.round(delivery) });
    if (assembly) lines.push({ label: 'Professional assembly on site', amt: Math.round(assembly) });
    return { items, meas, hours, materials, labour, markup, delivery, assembly, cost, profit: total - cost - delivery - assembly, total, lines, sqft: meas.floor };
  };

})(window);
