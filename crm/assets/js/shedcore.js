/* Shedify: shed geometry shared by the website and the CRM.
   Measures a design (floor, walls, roof, windows, doors) and describes it in plain words.
   No prices or costs live here. */
(function (global) {
  const JPF = global.JPF;

  /* Same wall/roof outline the 3D model uses (front end, x across, y up). */
  JPF.profile = function (style, W) {
    switch (style) {
      case 'barn': { const H = 6.2, R = W * 0.44; return { H, pts: [[-W / 2, H], [-W / 2 + W * 0.17, H + R * 0.62], [0, H + R], [W / 2 - W * 0.17, H + R * 0.62], [W / 2, H]] }; }
      case 'modern': { const H = 8.8, rise = W * 0.17; return { H, pts: [[-W / 2, H + rise], [W / 2, H]] }; }
      case 'saltbox': { const H = 7.2, R = W * 0.3; return { H, pts: [[-W / 2, H - 1.1], [-W / 2 + W * 0.38, H + R], [W / 2, H]] }; }
      case 'workshop': { const H = 8.6, R = W * 0.23; return { H, pts: [[-W / 2, H], [0, H + R], [W / 2, H]] }; }
      case 'cottage': { const H = 7, R = W * 0.34; return { H, pts: [[-W / 2, H], [0, H + R], [W / 2, H]] }; }
      default: { const H = 7, R = W * 0.27; return { H, pts: [[-W / 2, H], [0, H + R], [W / 2, H]] }; }
    }
  };

  /* Measure a shed design. */
  JPF.measure = function (c) {
    const W = +c.width, D = +c.depth, { pts } = JPF.profile(c.style, W);
    const hL = pts[0][1], hR = pts[pts.length - 1][1];
    let endArea = 0; for (let i = 0; i < pts.length - 1; i++) endArea += (pts[i + 1][0] - pts[i][0]) * (pts[i][1] + pts[i + 1][1]) / 2;
    let slope = 0; for (let i = 0; i < pts.length - 1; i++) slope += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const roof = Math.round((slope + 1.5) * (D + 1.1));
    const metal = !!JPF.findColor('roof', c.roof).metal;
    let sideWin = +c.sideWindows || 0, front = !!c.frontWindows && c.door !== 'garage';
    if (global.JPF3D && global.JPF3D.layout) { const L = global.JPF3D.layout(c); sideWin = Math.min(sideWin, L.maxSide); front = front && L.frontFits; }
    const windows = sideWin + (front ? 2 : 0);
    const floor = W * D, wall = Math.round(2 * endArea + (hL + hR) * D);
    return {
      floor, wall, roof, perim: 2 * (W + D), length: D, windows,
      each: 1, window: windows, shutters: c.shutters ? windows : 0,
      roofShingle: metal ? 0 : roof, roofMetal: metal ? roof : 0,
      doorSingle: c.door === 'single' ? 1 : 0, doorDouble: c.door === 'double' ? 1 : 0, doorBarn: c.door === 'barn' ? 1 : 0, doorGarage: c.door === 'garage' ? 1 : 0, doorWindow: c.doorWindow && c.door !== 'garage' ? (c.door === 'single' ? 1 : 2) : 0,
      paint: c.factoryPaint ? wall : 0, floorUp: c.floorUpgrade ? floor : 0, loft: c.loft ? Math.round(floor / 3) : 0,
      ramp: c.ramp ? 1 : 0, shelving: c.shelving ? 1 : 0, workbench: c.workbench ? 1 : 0
    };
  };

  /* Plain-language summary of a design, used on the site, WhatsApp and the backend. */
  JPF.describe = function (c) {
    const st = JPF.STYLES[c.style] || JPF.STYLES.gable;
    const meas = JPF.measure(c);
    const ex = [['ramp', 'ramp'], ['loft', 'storage loft'], ['shelving', 'shelving'], ['workbench', 'workbench'], ['floorUpgrade', 'T&G floor'], ['factoryPaint', 'factory paint']].filter(([k]) => c[k]).map(([, n]) => n);
    return [
      ['Style', `${st.name}, ${c.width}′ × ${c.depth}′ (${c.width * c.depth} sq ft)`],
      ['Door', (JPF.DOOR_NAMES[c.door] || '').replace(' (Z-brace)', '') + (c.doorWindow ? ', with window' : ', no window')],
      ['Windows', meas.windows ? `${meas.windows}${c.shutters ? ' with shutters' : ''}` : 'None'],
      ['Colours', `${JPF.colorName('walls', c.wall)} walls, ${JPF.colorName('trim', c.trim)} trim, ${JPF.colorName('roof', c.roof)} roof`],
      ['Extras', ex.length ? ex.join(', ') : 'None'],
      ['Delivery', { kit: 'Pick up from the shop', delivered: 'Trailer delivery', assembled: 'Delivery + professional assembly' }[c.tier || 'delivered'] + (c.town ? ` to ${c.town}` : '')]
    ];
  };
})(window);
