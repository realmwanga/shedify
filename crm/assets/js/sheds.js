/* Shedify: shed styles, catalog data, pricing and the SVG shed drawing engine.
   Every shed image on the site is drawn by JPF.drawShed(), so the catalog, the
   configurator and the admin all show the same original artwork.
   ALL PRICES ARE PLACEHOLDERS until Pete Fehr confirms them. */
(function (global) {
  const JPF = {};

  /* The four shades customers can choose: black, natural and two browns.
     "legacy" shades are no longer offered; they stay so older leads and orders still show the right colour. */
  JPF.COLORS = {
    walls: [
      { id: 'natural', name: 'Natural', hex: '#BC9A6F' },
      { id: 'lightbrown', name: 'Light Brown', hex: '#875F42' },
      { id: 'darkbrown', name: 'Dark Brown', hex: '#533A2D' },
      { id: 'black', name: 'Black', hex: '#2F3033' }
    ],
    trim: [
      { id: 'natural', name: 'Natural', hex: '#C6A67C' },
      { id: 'lightbrown', name: 'Light Brown', hex: '#875F42' },
      { id: 'darkbrown', name: 'Dark Brown', hex: '#543A2D' },
      { id: 'black', name: 'Black', hex: '#2B2C2F' }
    ],
    roof: [
      { id: 'black', name: 'Black Shingle', hex: '#3E3F44', metal: false },
      { id: 'brown', name: 'Dark Brown Shingle', hex: '#5F493C', metal: false },
      { id: 'lightbrown', name: 'Light Brown Shingle', hex: '#8E6F56', metal: false },
      { id: 'blackmetal', name: 'Black Metal', hex: '#34353A', metal: true },
      { id: 'brownmetal', name: 'Dark Brown Metal', hex: '#54402F', metal: true }
    ]
  };
  JPF.LEGACY_COLORS = {
    walls: [
      { id: 'barnred', name: 'Heritage Red', hex: '#8A4D46' },
      { id: 'navy', name: 'Harbour Navy', hex: '#3B4260' },
      { id: 'charcoal', name: 'Iron Grey', hex: '#55585D' },
      { id: 'sage', name: 'Prairie Sage', hex: '#9AA590' },
      { id: 'clay', name: 'Warm Greige', hex: '#BDB2A1' },
      { id: 'cream', name: 'Linen White', hex: '#E7E2D6' },
      { id: 'pewter', name: 'Slate Blue', hex: '#71808F' },
      { id: 'forest', name: 'Spruce', hex: '#5E6E60' },
      { id: 'cedar', name: 'Mocha Cedar', hex: '#8F6E5A' }
    ],
    trim: [
      { id: 'white', name: 'Soft White', hex: '#F4F2EC' },
      { id: 'black', name: 'Graphite', hex: '#34363B' },
      { id: 'cream', name: 'Cream', hex: '#E9E1CF' },
      { id: 'navy', name: 'Navy', hex: '#3B4260' },
      { id: 'gold', name: 'Sandstone', hex: '#CDBB98' }
    ],
    roof: [
      { id: 'charcoal', name: 'Charcoal Shingle', hex: '#5A5C61', metal: false },
      { id: 'weathered', name: 'Weathered Wood Shingle', hex: '#857B70', metal: false },
      { id: 'black', name: 'Onyx Shingle', hex: '#3E3F44', metal: false },
      { id: 'redmetal', name: 'Burgundy Metal', hex: '#7A4743', metal: true },
      { id: 'navymetal', name: 'Navy Metal', hex: '#404764', metal: true },
      { id: 'galv', name: 'Galvalume Metal', hex: '#AEB2B5', metal: true }
    ]
  };

  JPF.findColor = (group, id) => JPF.COLORS[group].find(c => c.id === id) || JPF.LEGACY_COLORS[group].find(c => c.id === id) || JPF.COLORS[group][0];
  JPF.colorHex = (group, id) => JPF.findColor(group, id).hex;
  JPF.colorName = (group, id) => JPF.findColor(group, id).name;

  JPF.STYLES = {
    gable: { name: 'Classic Gable', short: 'Gable', rate: 30, blurb: 'The all-rounder. Simple to build, sheds snow, fits any yard.' },
    cottage: { name: 'Cottage', short: 'Cottage', rate: 35, blurb: 'A steeper gable roof with cabin character. Add windows and shutters to dress it up.' },
    barn: { name: 'Gambrel Barn', short: 'Barn', rate: 33, blurb: 'Classic prairie barn roof with loft space overhead.' },
    modern: { name: 'Modern Lean-To', short: 'Modern', rate: 37, blurb: 'Clean single-slope roof. Office, studio or storage.' },
    workshop: { name: 'Workshop', short: 'Workshop', rate: 34, blurb: 'Taller walls with room for a workbench, tools and the mower.' },
    saltbox: { name: 'Saltbox', short: 'Saltbox', rate: 34, blurb: 'Off-centre ridge for a long back slope. Old-farmstead character.' }
  };

  JPF.SIZES = {
    widths: [8],
    depths: [8, 10, 12]
  };

  // Placeholder pricing. Kit price = base + sqft x style rate + options.
  JPF.PRICING = {
    base: 950,
    doors: { single: 0, double: 260, barn: 340, garage: 1180 },
    sideWindow: 145,
    shutters: 55,          // per window
    frontWindows: 290,     // pair beside the door
    ramp: 220,
    loft: 8,               // per sq ft of floor
    shelving: 185,
    workbench: 265,
    floorUpgrade: 3.5,     // per sq ft
    metalRoof: 4.5,        // per sq ft
    factoryPaint: 3,       // per sq ft (otherwise pre-primed)
    tiers: {
      kit: { name: 'Kit only (you pick up)', perSqft: 0, flat: 0 },
      delivered: { name: 'Kit + trailer delivery', perSqft: 0, flat: 0 },
      assembled: { name: 'Delivered + professional assembly', perSqft: 14, flat: 450 }
    },
    freeDeliveryKm: 50,
    perKm: 2.6
  };

  JPF.price = function (c) {
    const P = JPF.PRICING;
    const st = JPF.STYLES[c.style] || JPF.STYLES.gable;
    const sqft = c.width * c.depth;
    const lines = [];
    const add = (label, amt) => { if (amt) lines.push({ label, amt: Math.round(amt) }); };
    add(`${st.name} ${c.width}×${c.depth} kit (${sqft} sq ft)`, P.base + sqft * st.rate);
    if (c.door && P.doors[c.door]) add(JPF.DOOR_NAMES[c.door], P.doors[c.door]);
    if (c.sideWindows) add(`${c.sideWindows} side window${c.sideWindows > 1 ? 's' : ''}`, c.sideWindows * P.sideWindow);
    if (c.frontWindows) add('Front window pair', P.frontWindows);
    const winCount = (c.sideWindows || 0) + (c.frontWindows ? 2 : 0);
    if (c.shutters && winCount) add(`Shutters (${winCount})`, winCount * P.shutters);
    const roof = JPF.findColor('roof', c.roof);
    if (roof && roof.metal) add('Metal roofing upgrade', sqft * P.metalRoof);
    if (c.factoryPaint) add('Factory-painted siding', sqft * P.factoryPaint);
    if (c.ramp) add('Heavy-duty ramp', P.ramp);
    if (c.loft) add('Storage loft', sqft * P.loft);
    if (c.shelving) add('Shelving package', P.shelving);
    if (c.workbench) add('Built-in workbench', P.workbench);
    if (c.floorUpgrade) add('3/4" tongue & groove floor upgrade', sqft * P.floorUpgrade);
    const tier = P.tiers[c.tier || 'delivered'];
    if (tier && (tier.perSqft || tier.flat)) add('Handyman assembly on site', tier.flat + sqft * tier.perSqft);
    if ((c.tier || 'delivered') !== 'kit') {
      const km = Number(c.km || 0);
      const extra = Math.max(0, km - P.freeDeliveryKm) * P.perKm;
      lines.push({ label: extra ? `Trailer delivery (${km} km)` : `Trailer delivery (free within ${P.freeDeliveryKm} km)`, amt: Math.round(extra) });
    }
    const total = lines.reduce((s, l) => s + l.amt, 0);
    return { lines, total, sqft };
  };

  JPF.DOOR_NAMES = { single: 'Single door', double: 'Double doors', barn: 'Double barn doors (Z-brace)', garage: 'Roll-up garage door' };
  JPF.DOORS = ['single', 'double', 'barn']; // doors offered now (a roll-up door needs a wider shed; its name stays for older orders)

  JPF.money = n => '$' + Math.round(n).toLocaleString('en-CA');

  /* ---------------- Catalog (placeholder models) ---------------- */
  const M = (id, name, style, width, depth, wall, trim, roof, door, sideWindows, extra) =>
    Object.assign({ id, name, style, width, depth, wall, trim, roof, door, sideWindows, frontWindows: false, shutters: false, ramp: false }, extra || {});
  JPF.MODELS = [
    M('starter', 'The Starter', 'gable', 8, 8, 'natural', 'darkbrown', 'brown', 'single', 0, { tags: ['Father & Son Weekend'], blurb: 'Our smallest kit. Mower, bikes and garden tools, with a footprint that suits a city yard.' }),
    M('prairie', 'The Prairie', 'gable', 8, 10, 'darkbrown', 'natural', 'black', 'double', 0, { tags: ['Our pick', 'Father & Son Weekend'], blurb: 'A great first shed. Double doors for the mower and the snowblower.' }),
    M('homestead', 'The Homestead', 'gable', 8, 12, 'black', 'natural', 'black', 'double', 0, { ramp: true, tags: ['Our pick'], blurb: 'Our longest kit with a heavy-duty ramp. Roll the mower and the snowblower straight in.' }),
    M('birchwood', 'The Birchwood', 'cottage', 8, 8, 'lightbrown', 'natural', 'brown', 'single', 0, { tags: ['Father & Son Weekend'], blurb: 'A steeper cottage roof in our smallest size. Add windows and shutters to dress it up.' }),
    M('lakeside', 'The Lakeside', 'cottage', 8, 12, 'natural', 'black', 'black', 'double', 0, { blurb: 'Cabin-at-the-lake looks for the yard or the cottage lot.' }),
    M('redriver', 'The Red River', 'barn', 8, 10, 'lightbrown', 'black', 'black', 'barn', 0, { loft: true, tags: ['Our pick'], blurb: 'The classic prairie barn roof, with a storage loft up top.' }),
    M('assiniboine', 'The Assiniboine', 'barn', 8, 12, 'darkbrown', 'natural', 'brown', 'barn', 0, { loft: true, ramp: true, blurb: 'Our longest barn, with loft and ramp. The most storage we make.' }),
    M('kildonan', 'The Kildonan', 'modern', 8, 10, 'black', 'natural', 'black', 'single', 0, { blurb: 'Clean single-slope design that looks sharp beside a newer home.' }),
    M('crescent', 'The Crescent Studio', 'modern', 8, 12, 'natural', 'black', 'blackmetal', 'double', 0, { floorUpgrade: true, blurb: 'Backyard workspace or gear room, with a stiffer floor and a metal roof. Add windows for light.' }),
    M('tradesman', 'The Tradesman', 'workshop', 8, 12, 'lightbrown', 'darkbrown', 'brown', 'double', 0, { workbench: true, blurb: 'Taller walls and a built-in workbench. A proper place for the tools.' }),
    M('harvest', 'The Harvest', 'saltbox', 8, 10, 'natural', 'lightbrown', 'lightbrown', 'double', 0, { blurb: 'Old-farmstead saltbox with a long side slope.' })
  ];
  JPF.MODELS.forEach(m => { m.tier = 'delivered'; m.price = JPF.price(m).total; m.tags = m.tags || []; m.sqft = m.width * m.depth; });


  /* ---------------- SVG drawing engine ---------------- */
  function shade(hex, pct) { // pct -1..1
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = pct < 0 ? 0 : 255, p = Math.abs(pct);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  JPF.shade = shade;
  let uid = 0;
  const pt = p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  const poly = (pts, attrs) => `<polygon points="${pts.map(pt).join(' ')}" ${attrs || ''}/>`;
  const line = (a, b, attrs) => `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" ${attrs || ''}/>`;
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k];
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  /* opts: style,width,depth,wall,trim,roof (color ids or hex), door, sideWindows, frontWindows, shutters, ramp, scene ('none'|'ground'|'yard') */
  JPF.drawShedSVG = function (o) {
    o = Object.assign({ style: 'gable', width: 8, depth: 10, wall: 'darkbrown', trim: 'natural', roof: 'black', door: 'double', sideWindows: 1, scene: 'ground' }, o || {});
    const id = 'sh' + (++uid);
    const wallC = o.wall[0] === '#' ? o.wall : JPF.colorHex('walls', o.wall);
    const trimC = o.trim[0] === '#' ? o.trim : JPF.colorHex('trim', o.trim);
    const roofObj = o.roof[0] === '#' ? { hex: o.roof, metal: false } : JPF.findColor('roof', o.roof);
    const roofC = roofObj.hex;
    const s = 14; // px per foot
    const W = o.width * s;
    const style = o.style;
    const H = (style === 'workshop' ? 8.5 : 7) * s;
    const offUnit = [0.56, -0.30]; // per foot of depth (already scaled by s below)
    const off = [o.depth * s * offUnit[0], o.depth * s * offUnit[1]];
    const ou = [offUnit[0] * s, offUnit[1] * s]; // 1 ft along depth
    const skid = 0.45 * s;
    const x0 = 0, gy = 0, y0 = gy - H;
    const BL = [x0, gy], BR = [x0 + W, gy];

    // front roof profile (left eave -> ... -> right eave), wall top corners
    let prof, wallTopL = [x0, y0], wallTopR = [x0 + W, y0];
    if (style === 'barn') {
      const R = W * 0.46;
      prof = [[x0, y0], [x0 + W * 0.15, y0 - R * 0.62], [x0 + W / 2, y0 - R], [x0 + W * 0.85, y0 - R * 0.62], [x0 + W, y0]];
    } else if (style === 'saltbox') {
      const R = W * 0.36;
      prof = [[x0, y0 + s * 0.8], [x0 + W * 0.38, y0 - R], [x0 + W, y0]];
      wallTopL = [x0, y0 + s * 0.8];
    } else if (style === 'modern') {
      const rise = W * 0.2;
      prof = [[x0, y0 - rise], [x0 + W, y0]];
      wallTopL = [x0, y0 - rise];
    } else {
      const R = W * (style === 'workshop' ? 0.26 : 0.3);
      prof = [[x0, y0], [x0 + W / 2, y0 - R], [x0 + W, y0]];
    }
    // overhang: extend profile ends outward along slope, pull roof forward
    const ov = s * 0.55;
    const extend = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy); return [a[0] + dx / l * ov, a[1] + dy / l * ov]; };
    const rp = prof.slice();
    rp[0] = extend(prof[0], prof[1]);
    rp[rp.length - 1] = extend(prof[prof.length - 1], prof[prof.length - 2]);
    const fwd = [-ou[0] * 0.5, -ou[1] * 0.5];
    const rf = rp.map(p => add(p, fwd));            // roof front edge
    const rb = rp.map(p => add(add(p, off), fwd, -1)); // roof back edge (slightly beyond back wall)

    const parts = [];
    const defs = [];
    const allPts = [BL, BR, add(BR, off), ...rf, ...rb, add(BL, [0, skid])];

    // ---- scene / shadow
    const foot = [add(BL, [0, skid]), add(BR, [0, skid]), add(add(BR, off), [0, skid]), add(add(BL, off), [0, skid])];
    defs.push(`<filter id="${id}b" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>`);
    parts.push(poly(foot.map(p => add(p, [14, 5])), `fill="#1b1a33" opacity=".22" filter="url(#${id}b)"`));

    // ---- back/left roof planes (drawn first)
    const roofDark = shade(roofC, -0.25), roofLight = shade(roofC, 0.08);
    for (let i = 0; i < rf.length - 1; i++) {
      const a = rf[i], b = rf[i + 1];
      if (b[1] < a[1]) parts.push(poly([a, b, rb[i + 1], rb[i]], `fill="${roofDark}"`)); // up-slope going right => left plane
    }

    // ---- skids
    parts.push(poly([BL, BR, add(BR, [0, skid]), add(BL, [0, skid])], `fill="#4a3a2c"`));
    parts.push(poly([BR, add(BR, off), add(add(BR, off), [0, skid]), add(BR, [0, skid])], `fill="#3a2d22"`));

    // ---- side wall (right)
    const sideTopF = wallTopR, sideTopB = add(wallTopR, off);
    const sideWall = [BR, sideTopF, sideTopB, add(BR, off)];
    const sideC = shade(wallC, -0.2);
    parts.push(poly(sideWall, `fill="${sideC}"`));
    defs.push(`<clipPath id="${id}s"><polygon points="${sideWall.map(pt).join(' ')}"/></clipPath>`);
    let sl = '';
    for (let u = 0.67; u < o.depth; u += 0.67) { const p = add(BR, ou, u); sl += line(p, add(p, [0, -H]), `stroke="${shade(sideC, -0.18)}" stroke-width="1"`); }
    parts.push(`<g clip-path="url(#${id}s)">${sl}</g>`);
    // corner board at back
    parts.push(poly([add(BR, off), add(add(BR, off), ou, -0.5), add(sideTopB, ou, -0.5), sideTopB], `fill="${shade(trimC, -0.12)}"`));
    // side point helper: u ft from front corner, v ft up from floor
    const SP = (u, v) => [BR[0] + ou[0] * u, BR[1] + ou[1] * u - v * s];
    const glassF = `url(#${id}g)`;
    defs.push(`<linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfe3f0"/><stop offset=".55" stop-color="#8fb3cc"/><stop offset="1" stop-color="#5f84a0"/></linearGradient>`);
    // side windows
    const nW = Math.max(0, Math.min(o.sideWindows || 0, Math.floor(o.depth / 4)));
    const winH = 2.4, winW = 2, winB = (style === 'workshop' ? 4.6 : 3.6);
    for (let i = 0; i < nW; i++) {
      const u = o.depth * (i + 1) / (nW + 1);
      const a = SP(u - winW / 2, winB), b = SP(u + winW / 2, winB), c = SP(u + winW / 2, winB + winH), d = SP(u - winW / 2, winB + winH);
      if (o.shutters) {
        const sh = shade(trimC === '#F7F5F0' ? '#25235F' : trimC, -0.05);
        parts.push(poly([SP(u - winW / 2 - 0.85, winB - 0.1), SP(u - winW / 2 - 0.15, winB - 0.1), SP(u - winW / 2 - 0.15, winB + winH + 0.1), SP(u - winW / 2 - 0.85, winB + winH + 0.1)], `fill="${shade(sh, -0.15)}"`));
        parts.push(poly([SP(u + winW / 2 + 0.15, winB - 0.1), SP(u + winW / 2 + 0.85, winB - 0.1), SP(u + winW / 2 + 0.85, winB + winH + 0.1), SP(u + winW / 2 + 0.15, winB + winH + 0.1)], `fill="${shade(sh, -0.15)}"`));
      }
      parts.push(poly([SP(u - winW / 2 - 0.2, winB - 0.2), SP(u + winW / 2 + 0.2, winB - 0.2), SP(u + winW / 2 + 0.2, winB + winH + 0.2), SP(u - winW / 2 - 0.2, winB + winH + 0.2)], `fill="${shade(trimC, -0.1)}"`));
      parts.push(poly([a, b, c, d], `fill="${glassF}"`));
      parts.push(line(SP(u, winB), SP(u, winB + winH), `stroke="${shade(trimC, -0.1)}" stroke-width="1.6"`));
      parts.push(line(SP(u - winW / 2, winB + winH / 2), SP(u + winW / 2, winB + winH / 2), `stroke="${shade(trimC, -0.1)}" stroke-width="1.6"`));
    }
    // workshop side man-door
    if (style === 'workshop' && o.depth >= 14) {
      const u0 = o.depth - 4.2;
      parts.push(poly([SP(u0 - 0.2, 0), SP(u0 + 3.2, 0), SP(u0 + 3.2, 7), SP(u0 - 0.2, 7)], `fill="${shade(trimC, -0.1)}"`));
      parts.push(poly([SP(u0, 0), SP(u0 + 3, 0), SP(u0 + 3, 6.8), SP(u0, 6.8)], `fill="${shade(trimC, -0.22)}"`));
    }

    // ---- front wall (gable end)
    const front = [BL, BR, ...prof.slice().reverse()];
    // ensure wall corners present for saltbox/modern (prof begins at wall tops already)
    parts.push(poly(front, `fill="${wallC}"`));
    defs.push(`<clipPath id="${id}f"><polygon points="${front.map(pt).join(' ')}"/></clipPath>`);
    let fl = '';
    for (let x = 0.67 * s; x < W; x += 0.67 * s) fl += line([x0 + x, gy], [x0 + x, gy - H * 2], `stroke="${shade(wallC, -0.12)}" stroke-width="1"`);
    // subtle light gradient
    defs.push(`<linearGradient id="${id}l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#000" stop-opacity=".06"/></linearGradient>`);
    parts.push(`<g clip-path="url(#${id}f)">${fl}<rect x="${x0}" y="${gy - H * 2.5}" width="${W}" height="${H * 2.5}" fill="url(#${id}l)"/></g>`);
    // corner boards
    const cb = 0.45 * s;
    parts.push(`<rect x="${x0}" y="${wallTopL[1]}" width="${cb}" height="${gy - wallTopL[1]}" fill="${trimC}"/>`);
    parts.push(`<rect x="${x0 + W - cb}" y="${wallTopR[1]}" width="${cb}" height="${gy - wallTopR[1]}" fill="${trimC}"/>`);
    // horizontal band at gable line
    if (style === 'gable' || style === 'cottage' || style === 'workshop' || style === 'barn') {
      parts.push(`<rect x="${x0}" y="${y0 - 2}" width="${W}" height="${0.3 * s}" fill="${trimC}"/>`);
    }

    // gable vent / clerestory
    if (style === 'modern' && o.clerestory) {
      const n = Math.max(2, Math.round(o.width / 3));
      const top = (xx) => wallTopL[1] + (wallTopR[1] - wallTopL[1]) * ((xx - x0) / W);
      for (let i = 0; i < n; i++) {
        const xa = x0 + cb + 4 + i * ((W - 2 * cb - 8) / n), xb = xa + (W - 2 * cb - 8) / n - 5;
        const ya = top(xa) + s * 0.55, yb = top(xb) + s * 0.55;
        parts.push(poly([[xa, ya], [xb, yb], [xb, yb + s * 1.1], [xa, ya + s * 1.1]], `fill="${glassF}" stroke="${trimC}" stroke-width="2"`));
      }
    } else if (style !== 'modern') {
      const apex = prof.reduce((m, p) => p[1] < m[1] ? p : m, prof[0]);
      const vx = apex[0], vy = (apex[1] + y0) / 2 + s * 0.2;
      const vw = s * 1.3, vh = s * 0.9;
      parts.push(`<rect x="${vx - vw / 2}" y="${vy - vh / 2}" width="${vw}" height="${vh}" fill="${trimC}" rx="1"/>`);
      for (let i = 1; i < 4; i++) parts.push(line([vx - vw / 2 + 2, vy - vh / 2 + i * vh / 4], [vx + vw / 2 - 2, vy - vh / 2 + i * vh / 4], `stroke="${shade(trimC, -0.35)}" stroke-width="1.2"`));
    }

    // doors
    const door = o.door || 'double';
    let dw = { single: 3, double: 5, barn: 5.5, garage: Math.min(9, o.width - 3) }[door] * s;
    let dh = (door === 'garage' ? 7.5 : 6.4) * s;
    if (door === 'garage' && o.width < 10) { dw = 5 * s; }
    const dx = x0 + W / 2 - dw / 2;
    const dy = gy - dh;
    const doorC = door === 'garage' ? '#F2F0EA' : wallC;
    parts.push(`<rect x="${dx - 0.3 * s}" y="${dy - 0.3 * s}" width="${dw + 0.6 * s}" height="${dh + 0.3 * s}" fill="${trimC}"/>`);
    parts.push(`<rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" fill="${shade(doorC, door === 'garage' ? 0 : -0.06)}"/>`);
    const dl = shade(doorC, -0.22);
    if (door === 'garage') {
      for (let i = 1; i < 5; i++) parts.push(line([dx, dy + i * dh / 5], [dx + dw, dy + i * dh / 5], `stroke="#c9c6bd" stroke-width="1.4"`));
      const cols = Math.max(3, Math.round(dw / (1.8 * s)));
      for (let c = 0; c < cols; c++) parts.push(`<rect x="${dx + 3 + c * (dw - 6) / cols}" y="${dy + 4}" width="${(dw - 6) / cols - 4}" height="${dh / 5 - 8}" fill="${glassF}" opacity=".85"/>`);
    } else {
      const leaves = door === 'single' ? 1 : 2;
      const lw = dw / leaves;
      for (let k = 0; k < leaves; k++) {
        const lx = dx + k * lw;
        // vertical boards
        for (let x = lx + 0.5 * s; x < lx + lw - 2; x += 0.5 * s) parts.push(line([x, dy], [x, dy + dh], `stroke="${dl}" stroke-width=".8" opacity=".6"`));
        const bw = 0.32 * s;
        parts.push(`<rect x="${lx + 2}" y="${dy + 2}" width="${lw - 4}" height="${bw}" fill="${trimC}"/>`);
        parts.push(`<rect x="${lx + 2}" y="${dy + dh - bw - 2}" width="${lw - 4}" height="${bw}" fill="${trimC}"/>`);
        parts.push(`<rect x="${lx + 2}" y="${dy + 2}" width="${bw}" height="${dh - 4}" fill="${trimC}"/>`);
        parts.push(`<rect x="${lx + lw - bw - 2}" y="${dy + 2}" width="${bw}" height="${dh - 4}" fill="${trimC}"/>`);
        if (o.doorWindow) {
          const my = dy + dh * 0.45; // glass above this rail
          parts.push(`<rect x="${lx + bw + 3}" y="${dy + bw + 4}" width="${lw - 2 * bw - 6}" height="${my - dy - bw - 5}" fill="${glassF}"/>`);
          parts.push(`<rect x="${lx + 2}" y="${my}" width="${lw - 4}" height="${bw}" fill="${trimC}"/>`);
          if (door !== 'single') parts.push(line([lx + bw + 2, dy + dh - bw - 2], [lx + lw - bw - 2, my + bw], `stroke="${trimC}" stroke-width="${bw * 0.85}"`));
        } else if (door === 'barn') {
          parts.push(line([lx + bw + 2, dy + dh - bw - 2], [lx + lw - bw - 2, dy + bw + 2], `stroke="${trimC}" stroke-width="${bw * 0.9}"`));
          parts.push(line([lx + bw + 2, dy + bw + 2], [lx + lw - bw - 2, dy + dh - bw - 2], `stroke="${trimC}" stroke-width="${bw * 0.9}"`));
          parts.push(`<rect x="${lx + 2}" y="${dy + dh / 2 - bw / 2}" width="${lw - 4}" height="${bw}" fill="${trimC}"/>`);
        } else if (door === 'double') {
          parts.push(line([lx + bw + 2, dy + dh - bw - 2], [lx + lw - bw - 2, dy + bw + 2], `stroke="${trimC}" stroke-width="${bw * 0.85}"`));
        }
      }
      // handle
      const hx = door === 'single' ? dx + dw - 0.5 * s : dx + dw / 2 + 4;
      parts.push(`<rect x="${hx - 1.5}" y="${dy + dh * 0.5}" width="3" height="${0.6 * s}" rx="1.5" fill="#1d1d22"/>`);
    }

    // front windows pair
    if (o.frontWindows && door !== 'garage') {
      const space = (W - dw) / 2 - cb;
      if (space > 1.7 * s) {
        const ww = Math.min(2 * s, space - (o.shutters ? 1.7 : 0.6) * s), wh = 2.4 * s, wy = gy - 6.1 * s;
        [x0 + cb + (space - ww) / 2, x0 + W - cb - (space + ww) / 2].forEach(wx => {
          if (o.shutters) {
            const shc = trimC === '#F7F5F0' ? '#25235F' : shade(trimC, -0.2);
            parts.push(`<rect x="${wx - 0.75 * s}" y="${wy - 2}" width="${0.6 * s}" height="${wh + 4}" fill="${shc}"/>`);
            parts.push(`<rect x="${wx + ww + 0.15 * s}" y="${wy - 2}" width="${0.6 * s}" height="${wh + 4}" fill="${shc}"/>`);
          }
          parts.push(`<rect x="${wx - 3}" y="${wy - 3}" width="${ww + 6}" height="${wh + 6}" fill="${trimC}"/>`);
          parts.push(`<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="${glassF}"/>`);
          parts.push(line([wx + ww / 2, wy], [wx + ww / 2, wy + wh], `stroke="${trimC}" stroke-width="2"`));
          parts.push(line([wx, wy + wh / 2], [wx + ww, wy + wh / 2], `stroke="${trimC}" stroke-width="2"`));
          if (style === 'cottage') { // flower box
            parts.push(`<rect x="${wx - 4}" y="${wy + wh + 4}" width="${ww + 8}" height="${0.5 * s}" fill="${shade(trimC, -0.15)}"/>`);
            for (let f = 0; f < 4; f++) parts.push(`<circle cx="${wx + 2 + f * (ww - 4) / 3}" cy="${wy + wh + 3}" r="3" fill="${['#EE4037', '#F6C445', '#EE4037', '#F6C445'][f]}"/>`);
          }
        });
      }
    }

    // ---- right roof planes + front fascia
    for (let i = 0; i < rf.length - 1; i++) {
      const a = rf[i], b = rf[i + 1];
      if (b[1] >= a[1]) {
        const steep = Math.abs((b[1] - a[1]) / (b[0] - a[0] + 0.001)) > 1.2;
        const col = steep ? shade(roofC, -0.08) : roofLight;
        parts.push(poly([a, b, rb[i + 1], rb[i]], `fill="${col}"`));
        // shingle courses or metal ribs
        if (roofObj.metal) {
          for (let t = 0.04; t < 1; t += 0.045) { const p = lerp(rf[i], rf[i + 1], 0); const q = add(add(a, [rb[i][0] - a[0], rb[i][1] - a[1]], t), [0, 0]); const r2 = add(b, [rb[i + 1][0] - b[0], rb[i + 1][1] - b[1]], t); parts.push(line(q, r2, `stroke="${shade(roofC, -0.22)}" stroke-width="1.1"`)); }
        } else {
          const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7));
          for (let k = 1; k < n; k++) { const p = lerp(a, b, k / n); const q = lerp(rb[i], rb[i + 1], k / n); parts.push(line(p, q, `stroke="${shade(roofC, -0.28)}" stroke-width="1"`)); }
        }
      }
    }
    // modern roof top surface (single slope goes down to the right so covered above) - nothing extra
    // fascia along front roof edge
    parts.push(`<polyline points="${rf.map(pt).join(' ')}" fill="none" stroke="${trimC}" stroke-width="${0.32 * s}" stroke-linejoin="round" stroke-linecap="square"/>`);
    // ridge cap line
    const ap = rf.reduce((m, p, i) => (p[1] < rf[m][1] ? i : m), 0);
    if (style !== 'modern') parts.push(line(rf[ap], rb[ap], `stroke="${shade(roofC, -0.35)}" stroke-width="2.5"`));

    // ramp
    if (o.ramp) {
      const rl = 3.2;
      const a = [dx - 4, gy + skid], b = [dx + dw + 4, gy + skid];
      const c = add(b, ou, -rl), d = add(a, ou, -rl);
      const c2 = [c[0], c[1] + skid * 0.2], d2 = [d[0], d[1] + skid * 0.2];
      parts.push(poly([[dx - 4, gy], [dx + dw + 4, gy], c2, d2], `fill="#9b7650"`));
      for (let k = 1; k < 5; k++) parts.push(line(lerp([dx - 4, gy], d2, k / 5), lerp([dx + dw + 4, gy], c2, k / 5), `stroke="#6e5236" stroke-width="1"`));
      allPts.push(c2, d2);
    }

    // bounds
    const xs = allPts.map(p => p[0]), ys = allPts.map(p => p[1]);
    const pad = 22;
    const minX = Math.min(...xs) - pad, maxX = Math.max(...xs) + pad + 14, minY = Math.min(...ys) - pad, maxY = Math.max(...ys) + pad;
    let vb = [minX, minY, maxX - minX, maxY - minY];
    if (o.fixedBox) vb = o.fixedBox;
    let scene = '';
    if (o.scene === 'yard') {
      const [vx, vy, vw, vh] = vb;
      defs.push(`<linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe0ee"/><stop offset="1" stop-color="#f4ead6"/></linearGradient>`);
      defs.push(`<linearGradient id="${id}grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#93a86a"/><stop offset="1" stop-color="#6f8a4c"/></linearGradient>`);
      const hz = gy - s * 1.6;
      scene = `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="url(#${id}sky)"/>` +
        `<path d="M${vx} ${hz} Q ${vx + vw * 0.25} ${hz - 18} ${vx + vw * 0.5} ${hz - 6} T ${vx + vw} ${hz - 10} V ${vy + vh} H ${vx} Z" fill="url(#${id}grass)"/>` +
        treeLine(vx, hz, vw, s);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(v => v.toFixed(1)).join(' ')}" role="img" aria-label="${(JPF.STYLES[style] || {}).name || ''} shed illustration" class="shed-svg"><defs>${defs.join('')}</defs>${scene}${parts.join('')}</svg>`;
  };

  function treeLine(vx, hz, vw, s) {
    let out = '';
    const seeds = [0.04, 0.11, 0.17, 0.83, 0.9, 0.96];
    seeds.forEach((f, i) => {
      const x = vx + vw * f, h = s * (5 + (i % 3) * 1.6);
      out += `<polygon points="${x},${hz - h} ${x - h * 0.28},${hz + 2} ${x + h * 0.28},${hz + 2}" fill="${i % 2 ? '#4f6b45' : '#5d7a4f'}"/>`;
    });
    return out;
  }

  /* Flatbed trailer carrying a flat-packed kit (hero illustration) */
  JPF.drawTrailer = function () {
    const wood = '#C99A62', woodD = '#9C7244';
    let boards = '';
    for (let i = 0; i < 6; i++) boards += `<rect x="${60 + i * 4}" y="${78 - i * 9}" width="${300 - i * 8}" height="9" fill="${i % 2 ? wood : '#D6AC75'}" stroke="${woodD}" stroke-width=".8"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 150" class="trailer-svg" role="img" aria-label="Flatbed trailer carrying a flat-packed shed kit">
      <ellipse cx="215" cy="136" rx="190" ry="8" fill="#1b1a33" opacity=".15"/>
      ${boards}
      <rect x="70" y="20" width="250" height="34" rx="3" fill="#25235F"/>
      <rect x="70" y="20" width="250" height="34" rx="3" fill="none" stroke="#1A1947" stroke-width="2"/>
      <text x="195" y="43" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="800" font-size="13" fill="#fff" letter-spacing="1">SHEDIFY SHED KIT</text>
      <path d="M84 20 v34 M306 20 v34" stroke="#EE4037" stroke-width="5"/>
      <rect x="40" y="96" width="340" height="12" fill="#2b2b33"/>
      <rect x="40" y="94" width="340" height="4" fill="#4a4a55"/>
      <path d="M40 102 L8 112 L2 112" stroke="#2b2b33" stroke-width="6" fill="none"/>
      <circle cx="4" cy="112" r="5" fill="#2b2b33"/>
      <path d="M250 106 q 48 -26 96 0 z" fill="#2b2b33"/>
      <g fill="#1d1d22"><circle cx="272" cy="118" r="15"/><circle cx="322" cy="118" r="15"/></g>
      <g fill="#8a8f96"><circle cx="272" cy="118" r="6"/><circle cx="322" cy="118" r="6"/></g>
      <rect x="374" y="98" width="8" height="6" fill="#EE4037"/>
    </svg>`;
  };

  /* Wall-framing illustration for the family build section */
  JPF.drawFraming = function () {
    let studs = '';
    for (let i = 0; i <= 10; i++) studs += `<rect x="${40 + i * 30}" y="60" width="8" height="170" fill="#D9B07A" stroke="#a37a48" stroke-width="1"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280" class="framing-svg" role="img" aria-label="Shed wall framing going up">
      <rect x="20" y="230" width="360" height="16" fill="#8d6a45"/>
      <polygon points="30,60 200,-10 370,60" fill="none" stroke="#D9B07A" stroke-width="9" stroke-linejoin="round"/>
      <line x1="200" y1="-6" x2="200" y2="60" stroke="#D9B07A" stroke-width="8"/>
      ${studs}
      <rect x="30" y="52" width="340" height="10" fill="#C99A62" stroke="#a37a48"/>
      <rect x="30" y="226" width="340" height="10" fill="#C99A62" stroke="#a37a48"/>
      <rect x="130" y="120" width="98" height="10" fill="#C99A62" stroke="#a37a48"/>
      <circle cx="320" cy="252" r="0" />
    </svg>`;
  };

  /* drawShed: a clean 3D render as an <img> when WebGL is available, otherwise the flat SVG. */
  JPF.drawShed = function (o) {
    o = Object.assign({ style: 'gable', width: 8, depth: 10, wall: 'darkbrown', trim: 'natural', roof: 'black', door: 'double', sideWindows: 1 }, o || {});
    if (global.JPF3D && global.JPF3D.supported) {
      try { return `<img class="shed-img" alt="${(JPF.STYLES[o.style] || {}).name || ''} shed" src="${global.JPF3D.image(o, o.img)}">`; } catch (e) { console.warn(e); }
    }
    return JPF.drawShedSVG(o);
  };

  global.JPF = JPF;
})(window);
