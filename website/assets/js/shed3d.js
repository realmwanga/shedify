/* Shedify — 3D shed builder and viewer (three.js r147).
   One parametric model drives every picture on the site: catalog thumbnails,
   the rotatable designer, product pages and the owner backend. */
(function (global) {
  if (!global.THREE) return;
  const T = global.THREE;
  T.ColorManagement && (T.ColorManagement.legacyMode = false);

  const JPF3D = {};
  JPF3D.supported = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();
  if (!JPF3D.supported) return;

  /* ---------- textures (drawn once, shared) ---------- */
  function canvasTex(w, h, draw, srgb = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (srgb) t.encoding = T.sRGBEncoding;
    return t;
  }
  let rnd = 1; const rand = () => { rnd = (rnd * 16807) % 2147483647; return (rnd - 1) / 2147483646; };
  let TEX = null;
  function textures() {
    if (TEX) return TEX;
    rnd = 7;
    TEX = {
      siding: canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = '#f3f3f3'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${rand() * 0.035})`; g.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 6 + rand() * 30); }
        for (let x = 0; x < w; x += 128) {
          g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(x, 0, 5, h);
          g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 5, 0, 5, h);
          g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 10, 0, 3, h);
        }
      }),
      shingle: canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, w, h);
        const cw = 128;
        for (let i = 0; i < w / cw; i++) {
          let y = (i % 2) * 48;
          while (y < h + 96) {
            const th = 80 + rand() * 30, v = 205 + Math.round(rand() * 40);
            g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * cw, y, cw, th);
            for (let k = 0; k < 120; k++) { g.fillStyle = `rgba(0,0,0,${rand() * 0.08})`; g.fillRect(i * cw + rand() * cw, y + rand() * th, 2, 2); }
            g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(i * cw, y, cw * 0.55, 3);
            y += th;
          }
          g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(i * cw + cw - 8, 0, 8, h);
          g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(i * cw + cw - 22, 0, 14, h);
        }
      }),
      metal: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#e4e4e4'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 64) {
          g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, y, w, 4);
          g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, y + 4, w, 5);
          g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(0, y + 30, w, 2);
        }
      }),
      garage: canvasTex(512, 512, (g, w, h) => {
        g.fillStyle = '#f4f2ed'; g.fillRect(0, 0, w, h);
        for (let r = 0; r < 4; r++) {
          const y = r * h / 4;
          g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y, w, 4);
          g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(0, y + 4, w, 3);
          if (r > 0) for (let c = 0; c < 4; c++) { g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 3; g.strokeRect(c * w / 4 + 14, y + 20, w / 4 - 28, h / 4 - 40); }
        }
      }),
      wood: canvasTex(256, 256, (g, w, h) => {
        g.fillStyle = '#e8d2b0'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(120,80,40,${0.05 + rand() * 0.1})`; g.lineWidth = 1 + rand() * 2; g.beginPath(); const y = rand() * h; g.moveTo(0, y); g.bezierCurveTo(w * .3, y + rand() * 8 - 4, w * .6, y + rand() * 8 - 4, w, y + rand() * 6 - 3); g.stroke(); }
      }),
      ground: canvasTex(512, 512, (g, w, h) => {
        const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.55, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      })
    };
    TEX.siding.repeat.set(1 / 2.67, 1 / 2.67);
    return TEX;
  }

  /* ---------- helpers ---------- */
  const hexOf = (group, id) => (id && id[0] === '#') ? id : JPF.colorHex(group, id);
  function scaleUV(geo, su, sv) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return geo; }
  function box(w, h, d, mat, x, y, z, parent, opt) {
    const g = new T.BoxGeometry(w, h, d);
    if (opt && opt.uv) scaleUV(g, opt.uv[0], opt.uv[1]);
    const m = new T.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (opt && opt.rz) m.rotation.z = opt.rz;
    if (opt && opt.rx) m.rotation.x = opt.rx;
    parent.add(m); return m;
  }
  function rectPath(x, y, w, h) { const p = new T.Path(); p.moveTo(x, y); p.lineTo(x + w, y); p.lineTo(x + w, y + h); p.lineTo(x, y + h); p.lineTo(x, y); return p; }
  function extrude(shape, depth, mat) { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); const m = new T.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m; }

  /* profile of the front (gable) end, x across width, y up from floor */
  const profile = (style, W) => JPF.profile(style, W);
  const topAt = (pts, x) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (x >= a[0] - 1e-6 && x <= b[0] + 1e-6) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[0][1]; };

  function doorSpec(door, W, style) {
    const s = { single: [3, 6.5], double: [Math.min(5, W - 2.4), 6.5], barn: [Math.min(5.6, W - 2.2), style === 'barn' ? 6.6 : 6.5], garage: [Math.min(9, W - 3), 7.2] }[door] || [5, 6.5];
    return { w: s[0], h: s[1] };
  }

  /* ---------- layout: where every door, window and trim piece goes ----------
     All openings are placed with their casings, sills and shutters counted, so
     nothing ever overlaps a door, a corner board, the frieze or the roof line.
     The designer uses the same rules to tell customers what fits. */
  const CAS = 0.3, CT = 0.36, GAP = 0.22, EDGE = 0.3;
  function layout(cfg) {
    const W = cfg.width, D = cfg.depth, style = cfg.style || 'gable', door = cfg.door || 'double';
    const { H, pts } = profile(style, W);
    const hR = pts[pts.length - 1][1];
    const frieze = style !== 'modern' && style !== 'saltbox';
    const roofLine = (x0, x1) => { let m = Infinity; for (let i = 0; i <= 12; i++) { const x = x0 + (x1 - x0) * i / 12; m = Math.min(m, topAt(pts, Math.max(-W / 2, Math.min(W / 2, x)))); } return m - EDGE; };
    const winTop = (x0, x1) => Math.min(roofLine(x0, x1), frieze ? H - 0.3 : Infinity) - CAS - 0.2;
    const L = { W, D, H, pts, hR, frieze };
    // door: fits under the roof line with its casing; double doors give way to front windows
    const ds = doorSpec(door, W, style);
    const wantFront = !!cfg.frontWindows && door !== 'garage';
    if (wantFront && door === 'double') ds.w = Math.min(ds.w, Math.max(4, W - 2 * (CAS + 2 * GAP + 1.4 + 0.8 + CT)));
    ds.h = Math.min(ds.h, roofLine(-ds.w / 2 - CAS, ds.w / 2 + CAS) - CAS - 0.25);
    L.ds = ds;
    L.splitFrieze = frieze && ds.h + CAS > H - 0.35;
    // modern clerestory band above the door
    L.clere = null;
    if (style === 'modern' && cfg.clerestory) { // older designs only
      const x0 = -W / 2 + CT + 0.4, x1 = W / 2 - CT - 0.4, y0 = ds.h + CAS + 0.4;
      const h = Math.min(1.2, roofLine(x0 - CAS, x1 + CAS) - CAS - 0.15 - y0);
      if (h >= 0.6) { const w = x1 - x0; L.clere = { x0, w, y: y0, h, n: Math.max(2, Math.round(w / 2.6)) }; }
    }
    const capTop = y => L.clere ? Math.min(y, L.clere.y - 0.35 - CAS) : y;
    // front window pair beside the door
    const fp = (w, sh) => sh ? 1.9 * w + 0.7 : w + 0.8;
    L.front = null; L.frontFits = false;
    {
      const a = ds.w / 2 + CAS + GAP, b = W / 2 - CT - GAP, avail = b - a;
      let sh = !!cfg.shutters, w = Math.min(2, sh ? (avail - 0.7) / 1.9 : avail - 0.8);
      if (sh && w < 1.4) { sh = false; w = Math.min(2, avail - 0.8); }
      const cx = (a + b) / 2;
      let top = capTop(winTop(cx - w / 2 - CAS, cx + w / 2 + CAS));
      let h = 2.6, y = Math.min(3.6, top - h); if (y < 2.4) { y = 2.4; h = top - y; }
      if (door !== 'garage' && w >= 1.1 && h >= 1.6) { L.frontFits = true; if (wantFront) L.front = { xs: [-cx, cx], w, h, y, shutters: sh }; }
    }
    // right wall: man door (workshop) + evenly spaced side windows
    L.manDoor = style === 'workshop' && D >= 14 ? { z: D / 2 - 3.1, w: 3, h: Math.min(6.7, hR - CAS - 0.5) } : null;
    const z0 = -D / 2 + CT + GAP, z1 = (L.manDoor ? L.manDoor.z - L.manDoor.w / 2 - CAS : D / 2 - CT) - GAP;
    const sw = 2, swh = 2.6, sideSh = !!cfg.shutters, foot = fp(sw, sideSh);
    const len = z1 - z0;
    L.maxSide = Math.max(0, Math.floor((len + 0.5) / (foot + 0.5)));
    const n = Math.min(Math.max(0, cfg.sideWindows || 0), L.maxSide);
    const sTop = hR - EDGE - CAS - 0.2;
    const sy = Math.min(style === 'workshop' ? 4.6 : 3.6, sTop - swh);
    L.side = { w: sw, h: swh, y: sy, shutters: sideSh, zs: Array.from({ length: n }, (_, i) => z0 + len * (2 * i + 1) / (2 * n)) };
    return L;
  }
  JPF3D._layout = layout;
  JPF3D.layout = cfg => { const L = layout(cfg); return { maxSide: L.maxSide, frontFits: L.frontFits, frontShutters: !!(L.front && L.front.shutters), doorWidth: L.ds.w }; };

  /* ---------- build the shed ---------- */
  JPF3D.build = function (cfg, opts) {
    opts = opts || {};
    const tex = textures();
    const W = cfg.width, D = cfg.depth, style = cfg.style || 'gable';
    const wallHex = hexOf('walls', cfg.wall), trimHex = hexOf('trim', cfg.trim);
    const roofObj = cfg.roof && cfg.roof[0] === '#' ? { hex: cfg.roof, metal: false } : JPF.findColor('roof', cfg.roof);
    const group = new T.Group();
    const mats = [];
    const M = (p) => { const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0, envMapIntensity: 0.55 }, p)); mats.push(m); return m; };
    const wallM = M({ color: wallHex, map: tex.siding });
    const trimM = M({ color: trimHex, roughness: 0.6 });
    const roofM = M({ color: roofObj.hex, map: roofObj.metal ? tex.metal : tex.shingle, roughness: roofObj.metal ? 0.45 : 0.95, metalness: roofObj.metal ? 0.35 : 0 });
    const glassM = M({ color: '#5d7482', roughness: 0.06, metalness: 0.5, envMapIntensity: 1.3 });
    const darkM = M({ color: '#2b2c30', roughness: 0.5, metalness: 0.4 });
    const skidM = M({ color: '#7d6a55', map: tex.wood, roughness: 0.9 });
    const floorM = M({ color: '#b49a78', map: tex.wood, roughness: 0.9 });
    const isWhiteTrim = ['#F4F2EC', '#E9E1CF', '#F7F5F0', '#EFE3C8'].includes(trimHex.toUpperCase());
    const shutterM = M({ color: isWhiteTrim ? JPF.shade(wallHex, -0.45) : trimHex, roughness: 0.6 });
    const t = 0.33; // wall thickness
    const { H, pts } = profile(style, W);
    const hL = pts[0][1], hR = pts[pts.length - 1][1];
    const FY = 0; // floor top
    const framing = !!opts.framing;

    // skids + floor
    const nSk = W <= 8 ? 2 : 3;
    for (let i = 0; i < nSk; i++) box(0.33, 0.33, D + 0.2, skidM, -W / 2 + 0.5 + i * (W - 1) / (nSk - 1), -0.62, 0, group, { uv: [1, D / 3] });
    box(W, 0.45, D, framing ? floorM : M({ color: '#6f6458', roughness: 0.9 }), 0, -0.225, 0, group, { uv: [W / 3, D / 3] });

    const door = cfg.door || 'double';
    const LY = layout(cfg), ds = LY.ds;
    const FW = LY.front, fwX = FW ? FW.xs : [], fwW = FW ? FW.w : 0, fwH = FW ? FW.h : 0, fwY = FW ? FW.y : 0;
    const CL = LY.clere;
    const swW = LY.side.w, swH = LY.side.h, swY = LY.side.y, swZ = LY.side.zs;
    const MD = LY.manDoor, manDoor = !!MD;

    if (framing) {
      const wood = M({ color: '#d9bb8f', map: tex.wood, roughness: 0.85 });
      const studs = (len, along, fixed, hAt, skip) => { for (let s = 0; s <= len + 0.01; s += 1.333) { const p = -len / 2 + Math.min(s, len); if (skip && skip(p)) continue; const h = hAt(p); if (along === 'x') box(0.14, h, 0.29, wood, p, h / 2, fixed, group); else box(0.29, h, 0.14, wood, fixed, h / 2, p, group); } };
      const fh = x => topAt(pts, Math.max(-W / 2, Math.min(W / 2, x)));
      studs(W - 0.2, 'x', D / 2 - 0.15, fh, x => Math.abs(x) < ds.w / 2);
      studs(W - 0.2, 'x', -D / 2 + 0.15, fh);
      studs(D, 'z', W / 2 - 0.15, () => hR);
      studs(D, 'z', -W / 2 + 0.15, () => hL);
      box(ds.w + 0.3, 0.45, 0.29, wood, 0, ds.h + 0.22, D / 2 - 0.15, group);
      box(0.29, 0.15, D, wood, W / 2 - 0.15, hR + 0.07, 0, group); box(0.29, 0.15, D, wood, -W / 2 + 0.15, hL + 0.07, 0, group);
      for (let z = -D / 2 + 0.1; z <= D / 2 - 0.05; z += 2) {
        for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); box(L + (i === 0 || i === pts.length - 2 ? 0.6 : 0), 0.45, 0.14, wood, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.2, z, group, { rz: Math.atan2(b[1] - a[1], b[0] - a[0]) }); }
        if (pts.length === 3) box(W * 0.7, 0.3, 0.14, wood, 0, (pts[0][1] + pts[1][1]) / 2, z, group);
      }
      group.userData.mats = mats; group.userData.height = Math.max(...pts.map(p => p[1]));
      return group;
    }

    // ---- front wall
    const fs = new T.Shape(); fs.moveTo(-W / 2, 0); fs.lineTo(W / 2, 0); pts.slice().reverse().forEach(p => fs.lineTo(p[0], p[1])); fs.lineTo(-W / 2, 0);
    fs.holes.push(rectPath(-ds.w / 2, 0.02, ds.w, ds.h));
    fwX.forEach(x => fs.holes.push(rectPath(x - fwW / 2, fwY, fwW, fwH)));
    if (CL) fs.holes.push(rectPath(CL.x0, CL.y, CL.w, CL.h));
    const front = extrude(fs, t, wallM); front.position.z = D / 2 - t; group.add(front);
    // ---- back wall
    const bs = new T.Shape(); bs.moveTo(-W / 2, 0); bs.lineTo(W / 2, 0); pts.slice().reverse().forEach(p => bs.lineTo(p[0], p[1])); bs.lineTo(-W / 2, 0);
    const back = extrude(bs, t, wallM); back.position.z = -D / 2; group.add(back);
    // ---- side walls
    const sideWall = (h, x, holes) => { const s = new T.Shape(); s.moveTo(-D / 2 + t, 0); s.lineTo(D / 2 - t, 0); s.lineTo(D / 2 - t, h); s.lineTo(-D / 2 + t, h); s.lineTo(-D / 2 + t, 0); (holes || []).forEach(p => s.holes.push(p)); const m = extrude(s, t, wallM); m.rotation.y = -Math.PI / 2; m.position.x = x; group.add(m); };
    const rHoles = swZ.map(z => rectPath(z - swW / 2, swY, swW, swH));
    if (MD) rHoles.push(rectPath(MD.z - MD.w / 2, 0.02, MD.w, MD.h));
    sideWall(hR, W / 2, rHoles);
    sideWall(hL, -W / 2 + t);
    // inside darkness so openings read as openings
    box(W - 2 * t - 0.02, Math.min(hL, hR) * 0.98, D - 2 * t - 0.02, M({ color: '#3d3a36', roughness: 1 }), 0, Math.min(hL, hR) * 0.49, 0, group).castShadow = false;

    // ---- trim: corners, frieze
    const ct = 0.36, cd = 0.09;
    [[-1, 1, hL], [1, 1, hR], [-1, -1, hL], [1, -1, hR]].forEach(([sx, sz, h]) => {
      box(ct, h, cd, trimM, sx * (W / 2 - ct / 2), h / 2, sz * (D / 2 + cd / 2), group);
      box(cd, h, ct, trimM, sx * (W / 2 + cd / 2), h / 2, sz * (D / 2 - ct / 2), group);
    });
    if (LY.frieze) {
      box(W, 0.3, cd, trimM, 0, H - 0.15, -D / 2 - cd / 2, group);
      if (LY.splitFrieze) { const e = ds.w / 2 + 0.3, sw = W / 2 - e; if (sw > 0.05) [-1, 1].forEach(sx => box(sw, 0.3, cd, trimM, sx * (e + sw / 2), H - 0.15, D / 2 + cd / 2, group)); }
      else box(W, 0.3, cd, trimM, 0, H - 0.15, D / 2 + cd / 2, group);
    }

    // ---- roof planes
    const rt = 0.24, ov = 0.75, ovz = 0.55, Dz = D + 2 * ovz;
    const maxY = Math.max(...pts.map(p => p[1]));
    for (let i = 0; i < pts.length - 1; i++) {
      let a = pts[i].slice(), b = pts[i + 1].slice();
      const dx = b[0] - a[0], dy = b[1] - a[1], L0 = Math.hypot(dx, dy), ux = dx / L0, uy = dy / L0;
      if (i === 0) { a = [a[0] - ux * ov, a[1] - uy * ov]; }
      if (i === pts.length - 2) { b = [b[0] + ux * ov, b[1] + uy * ov]; }
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let nx = -uy, ny = ux; if (ny < 0) { nx = -nx; ny = -ny; }
      const cx = (a[0] + b[0]) / 2 + nx * rt / 2, cy = (a[1] + b[1]) / 2 + ny * rt / 2;
      const ang = Math.atan2(dy, dx);
      box(L, rt, Dz, roofM, cx, cy, 0, group, { rz: ang, uv: roofObj.metal ? [L / 3, Dz / 3] : [L / 2.4, Dz / 4.6] });
      // rake / fascia trim front and back
      [1, -1].forEach(sz => box(L, rt + 0.26, 0.12, trimM, cx - nx * 0.08, cy - ny * 0.08, sz * (Dz / 2 + 0.02), group, { rz: ang }));
    }
    // eave fascia boards along the length
    const eaveTrim = (p, q) => { const dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy); const e = [p[0] + dx / l * ov, p[1] + dy / l * ov]; box(0.12, rt + 0.3, Dz + 0.2, trimM, e[0] + Math.sign(dx) * 0.04, e[1] + 0.05, 0, group); };
    eaveTrim(pts[0], pts[1]); eaveTrim(pts[pts.length - 1], pts[pts.length - 2]);
    // ridge / knuckle caps
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a1 = Math.atan2(p[1] - pts[i - 1][1], p[0] - pts[i - 1][0]), a2 = Math.atan2(pts[i + 1][1] - p[1], pts[i + 1][0] - p[0]);
      box(0.55, 0.16, Dz + 0.02, roofObj.metal ? roofM : M({ color: JPF.shade(roofObj.hex, -0.15), roughness: 0.9 }), p[0], p[1] + rt + 0.02, 0, group, { rz: (a1 + a2) / 2 });
    }

    // ---- doors (front)
    const zf = D / 2;
    const casing = (x, y, w, h, z, mat, sideways) => { // frame around an opening on a face
      const c = 0.3;
      if (!sideways) { box(w + 2 * c, c, cd, mat, x, y + h + c / 2, z, group); box(c, h, cd, mat, x - w / 2 - c / 2, y + h / 2, z, group); box(c, h, cd, mat, x + w / 2 + c / 2, y + h / 2, z, group); }
      else { box(cd, c, w + 2 * c, mat, z, y + h + c / 2, x, group); box(cd, h, c, mat, z, y + h / 2, x - w / 2 - c / 2, group); box(cd, h, c, mat, z, y + h / 2, x + w / 2 + c / 2, group); }
    };
    casing(0, 0, ds.w, ds.h, zf + cd / 2, trimM);
    if (door === 'garage') {
      const gm = M({ color: '#f1efe9', map: tex.garage, roughness: 0.55 });
      box(ds.w, ds.h, 0.12, gm, 0, ds.h / 2, zf - 0.2, group);
      const nl = Math.max(3, Math.round(ds.w / 2));
      for (let i = 0; i < nl; i++) box(ds.w / nl - 0.5, 0.75, 0.05, glassM, -ds.w / 2 + (i + 0.5) * ds.w / nl, ds.h * 0.78, zf - 0.12, group);
    } else {
      const leaves = door === 'single' ? 1 : 2, lw = ds.w / leaves;
      const leafM = door === 'single' ? trimM : wallM;
      const bat = door === 'single' ? null : trimM;
      for (let k = 0; k < leaves; k++) {
        const lx = -ds.w / 2 + lw * (k + 0.5), z0 = zf - 0.16;
        box(lw - 0.04, ds.h - 0.02, 0.14, leafM, lx, ds.h / 2, z0, group, { uv: [lw, ds.h] });
        const bz = z0 + 0.1, b = 0.32;
        if (bat) {
          box(lw - 0.04, b, 0.07, bat, lx, b / 2 + 0.05, bz, group); box(lw - 0.04, b, 0.07, bat, lx, ds.h - b / 2 - 0.02, bz, group);
          box(b, ds.h - 0.1, 0.07, bat, lx - lw / 2 + b / 2 + 0.02, ds.h / 2, bz, group); box(b, ds.h - 0.1, 0.07, bat, lx + lw / 2 - b / 2 - 0.02, ds.h / 2, bz, group);
          const iw = lw - 2 * b - 0.04, ih = ds.h - 2 * b - 0.07;
          if (cfg.doorWindow) { // glass in the top part of each leaf, brace below
            const top = ds.h - b - 0.02, rail = ds.h * 0.56, low = b + 0.05;
            box(iw, top - rail - b / 2, 0.05, glassM, lx, (top + rail + b / 2) / 2, bz - 0.02, group);
            box(0.07, top - rail - b / 2, 0.06, bat, lx, (top + rail + b / 2) / 2, bz, group);
            box(lw - 0.04, b, 0.07, bat, lx, rail, bz, group);
            const hh = rail - b / 2 - low, L = Math.hypot(iw, hh), a = Math.atan2(hh, iw);
            box(L, b * 0.9, 0.06, bat, lx, (rail - b / 2 + low) / 2, bz - 0.005, group, { rz: k ? -a : a });
          } else if (door === 'barn') {
            box(lw - 0.04, b, 0.07, bat, lx, ds.h / 2, bz, group);
            const hh = (ih - b) / 2;
            [[ds.h / 2 - b / 2 - hh / 2], [ds.h / 2 + b / 2 + hh / 2]].forEach(([cy]) => { const L = Math.hypot(iw, hh); const a = Math.atan2(hh, iw); box(L, b * 0.9, 0.06, bat, lx, cy, bz - 0.005, group, { rz: (k ? -a : a) }); });
          } else {
            const L = Math.hypot(iw, ih), a = Math.atan2(ih, iw);
            box(L, b * 0.9, 0.06, bat, lx, ds.h / 2, bz - 0.005, group, { rz: k ? -a : a });
          }
        } else {
          // single painted door: raised panels, with glass on top if chosen
          box(lw - 1.0, ds.h * 0.33, 0.05, cfg.doorWindow ? glassM : M({ color: JPF.shade(trimHex, -0.06), roughness: 0.6 }), lx, ds.h * 0.72, z0 + 0.08, group);
          box(lw - 1.0, 0.08, 0.04, M({ color: JPF.shade(trimHex, -0.12) }), lx, ds.h * 0.535, z0 + 0.09, group);
          box(lw - 1.0, ds.h * 0.36, 0.04, M({ color: JPF.shade(trimHex, -0.06), roughness: 0.6 }), lx, ds.h * 0.25, z0 + 0.09, group);
        }
      }
      const hx = door === 'single' ? ds.w / 2 - 0.35 : 0.22;
      box(0.08, 0.5, 0.1, darkM, hx, ds.h * 0.48, zf + 0.02, group);
      if (door !== 'single') box(0.08, 0.5, 0.1, darkM, -0.22, ds.h * 0.48, zf + 0.02, group);
    }

    // ---- front windows (+ cottage flower boxes)
    const windowAt = (x, y, w, h, z, sideways) => {
      if (!sideways) { box(w, h, 0.05, glassM, x, y + h / 2, z - 0.2, group); box(0.09, h, 0.06, trimM, x, y + h / 2, z - 0.15, group); box(w, 0.09, 0.06, trimM, x, y + h / 2, z - 0.15, group); }
      else { box(0.05, h, w, glassM, z - 0.2, y + h / 2, x, group); box(0.06, h, 0.09, trimM, z - 0.15, y + h / 2, x, group); box(0.06, 0.09, w, trimM, z - 0.15, y + h / 2, x, group); }
      casing(x, y, w, h, z + cd / 2, trimM, sideways);
      // sill
      if (!sideways) box(w + 0.8, 0.14, 0.28, trimM, x, y - 0.07, z + 0.12, group); else box(0.28, 0.14, w + 0.8, trimM, z + 0.12, y - 0.07, x, group);
      if (sideways ? LY.side.shutters : (FW && FW.shutters)) {
        if (!sideways) [-1, 1].forEach(s => box(w * 0.45, h + 0.5, 0.08, shutterM, x + s * (w / 2 + 0.3 + w * 0.225 + 0.05), y + h / 2, z + 0.06, group));
        else [-1, 1].forEach(s => box(0.08, h + 0.5, w * 0.45, shutterM, z + 0.06, y + h / 2, x + s * (w / 2 + 0.3 + w * 0.225 + 0.05), group));
      }
    };
    fwX.forEach(x => {
      windowAt(x, fwY, fwW, fwH, zf, false);
      if (style === 'cottage') {
        box(fwW + 0.5, 0.45, 0.45, shutterM, x, fwY - 0.5, zf + 0.25, group);
        const leaf = M({ color: '#7f8f6c', roughness: 0.9 }), bloom = M({ color: '#c9a7a0', roughness: 0.9 }), bloom2 = M({ color: '#e3d6bf', roughness: 0.9 });
        for (let i = 0; i < 7; i++) { const s = new T.Mesh(new T.SphereGeometry(0.17 + (i % 3) * 0.03, 12, 10), i % 3 === 0 ? bloom : i % 3 === 1 ? leaf : bloom2); s.position.set(x - fwW / 2 + (i + 0.5) * fwW / 7, fwY - 0.2 + (i % 2) * 0.06, zf + 0.25); s.castShadow = true; group.add(s); }
      }
    });
    if (CL) {
      const cx = CL.x0 + CL.w / 2;
      box(CL.w, CL.h, 0.05, glassM, cx, CL.y + CL.h / 2, zf - 0.2, group);
      casing(cx, CL.y, CL.w, CL.h, zf + cd / 2, trimM);
      box(CL.w + 0.6, 0.12, 0.2, trimM, cx, CL.y - 0.06, zf + 0.08, group);
      for (let i = 1; i < CL.n; i++) box(0.16, CL.h, 0.08, trimM, CL.x0 + i * CL.w / CL.n, CL.y + CL.h / 2, zf - 0.12, group);
    }
    // ---- side windows (right wall)
    swZ.forEach(z => windowAt(z, swY, swW, swH, W / 2, true));
    if (MD) { const z = MD.z; box(0.12, MD.h - 0.02, MD.w - 0.04, trimM, W / 2 - 0.16, MD.h / 2, z, group); casing(z, 0, MD.w, MD.h, W / 2 + cd / 2, trimM, true); box(0.1, 0.45, 0.08, darkM, W / 2 + 0.02, MD.h * 0.48, z + 1.15, group); if (cfg.doorWindow) box(0.05, MD.h * 0.3, 1.8, glassM, W / 2 - 0.08, MD.h * 0.74, z, group); }

    // ---- gable vent
    if (style !== 'modern') {
      const apex = pts.reduce((m, p) => p[1] > m[1] ? p : m, pts[0]);
      const vy = (apex[1] + H) / 2 + 0.1, vx = style === 'saltbox' ? apex[0] + 0.3 : 0;
      if (apex[1] - H > 1.8) {
        box(1.5, 1.0, 0.1, trimM, vx, vy, zf + 0.04, group);
        for (let i = 0; i < 4; i++) box(1.2, 0.07, 0.06, M({ color: JPF.shade(trimHex, -0.3) }), vx, vy - 0.33 + i * 0.22, zf + 0.1, group);
      }
    }
    // ---- ramp
    if (cfg.ramp) {
      const rl = 3.4, drop = 0.7, a = Math.atan2(drop, rl);
      box(ds.w + 0.4, 0.18, Math.hypot(rl, drop), M({ color: '#a8916f', map: tex.wood, roughness: 0.9 }), 0, -drop / 2 - 0.05, zf + rl / 2 + 0.05, group, { rx: a, uv: [1, 1] });
    }
    group.userData.mats = mats;
    group.userData.height = maxY;
    return group;
  };

  function disposeGroup(g) {
    g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    (g.userData.mats || []).forEach(m => m.dispose());
  }

  /* ---------- stage: lights, ground, environment ---------- */
  function makeStage(renderer, opts) {
    const scene = new T.Scene();
    if (!renderer._jpfEnv) { const pm = new T.PMREMGenerator(renderer); renderer._jpfEnv = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; pm.dispose(); }
    scene.environment = renderer._jpfEnv;
    scene.add(new T.HemisphereLight(0xf4f1ea, 0xc9c2b4, 0.55));
    const sun = new T.DirectionalLight(0xfff6ea, 1.35);
    sun.position.set(-11, 34, 15); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5;
    const sc = sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 20; sc.bottom = -20; sc.near = 1; sc.far = 80;
    scene.add(sun);
    const fill = new T.DirectionalLight(0xdfe6f0, 0.32); fill.position.set(18, 8, 4); scene.add(fill);
    const gy = -0.79;
    if (opts.ground !== false) {
      const gm = new T.MeshStandardMaterial({ color: opts.groundColor || '#e7e2d8', map: textures().ground, transparent: true, roughness: 1, depthWrite: false });
      const g = new T.Mesh(new T.PlaneGeometry(70, 70), gm); g.rotation.x = -Math.PI / 2; g.position.y = gy - 0.01; g.receiveShadow = false; scene.add(g);
    }
    const sh = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: opts.shadow || 0.13 }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = gy; sh.receiveShadow = true; scene.add(sh);
    return scene;
  }
  function newRenderer(canvas, w, h) {
    const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setSize(w, h, false);
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.LinearToneMapping; r.toneMappingExposure = 0.92;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    return r;
  }
  function frameFor(cfg, group) {
    const bb = new T.Box3().setFromObject(group); const s = bb.getBoundingSphere(new T.Sphere());
    return { center: new T.Vector3(0, s.center.y * 0.85, 0), radius: s.radius };
  }
  function camPos(center, dist, az, el) { // az: 0 = front, + = toward right side
    return new T.Vector3(center.x + dist * Math.cos(el) * Math.sin(az), center.y + dist * Math.sin(el), center.z + dist * Math.cos(el) * Math.cos(az));
  }

  /* ---------- static images (catalog cards, thumbnails) ---------- */
  let TR = null; const cache = new Map();
  JPF3D.image = function (cfg, opts) {
    opts = opts || {};
    const key = JSON.stringify([cfg.style, cfg.width, cfg.depth, cfg.wall, cfg.trim, cfg.roof, cfg.door, cfg.sideWindows, !!cfg.frontWindows, !!cfg.shutters, !!cfg.ramp, !!cfg.doorWindow, !!cfg.clerestory, !!opts.framing, opts.w, opts.h, opts.az]);
    if (cache.has(key)) return cache.get(key);
    const w = opts.w || 720, h = opts.h || 540;
    if (!TR) { TR = { canvas: document.createElement('canvas') }; TR.r = newRenderer(TR.canvas, w, h); TR.r.setPixelRatio(1); }
    TR.r.setSize(w, h, false);
    const scene = makeStage(TR.r, { ground: false, shadow: 0.14 });
    const g = JPF3D.build(cfg, { framing: opts.framing }); scene.add(g);
    const f = frameFor(cfg, g);
    const cam = new T.PerspectiveCamera(26, w / h, 0.1, 400);
    const dist = f.radius / Math.sin(T.MathUtils.degToRad(13)) * (opts.zoom || 1.02);
    cam.position.copy(camPos(f.center, dist, opts.az != null ? opts.az : 0.62, opts.el != null ? opts.el : 0.3));
    cam.lookAt(f.center);
    TR.r.render(scene, cam);
    const url = TR.canvas.toDataURL('image/png');
    disposeGroup(g);
    cache.set(key, url);
    return url;
  };

  /* ---------- interactive viewer ---------- */
  JPF3D.viewer = function (container, cfg, opts) {
    opts = opts || {};
    const canvas = document.createElement('canvas'); canvas.className = 'shed-canvas';
    container.innerHTML = ''; container.appendChild(canvas);
    const rect = () => container.getBoundingClientRect();
    let { width: w, height: h } = rect();
    const r = newRenderer(canvas, w || 600, h || 400);
    const scene = makeStage(r, { groundColor: opts.groundColor, shadow: 0.16 });
    const cam = new T.PerspectiveCamera(28, (w || 600) / (h || 400), 0.1, 500);
    const controls = new T.OrbitControls(cam, canvas);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.49; controls.minPolarAngle = 0.05;
    controls.autoRotate = !!opts.autoRotate; controls.autoRotateSpeed = opts.autoRotateSpeed || 0.9;
    controls.rotateSpeed = 0.7; controls.zoomSpeed = 0.8;
    let group = null, frame = null, anim = null, alive = true, firstFit = true;
    const fitDist = () => { const v = T.MathUtils.degToRad(14), hh = Math.atan(Math.tan(v) * cam.aspect); return frame.radius / Math.sin(Math.min(v, hh)) * (opts.zoom || 1.0); };
    function set(c) {
      if (group) { scene.remove(group); disposeGroup(group); }
      group = JPF3D.build(c, { framing: opts.framing }); scene.add(group);
      const nf = frameFor(c, group);
      frame = nf;
      controls.target.copy(nf.center);
      controls.minDistance = nf.radius * 1.6; controls.maxDistance = nf.radius * 14;
      if (firstFit) { cam.position.copy(camPos(nf.center, fitDist(), opts.az != null ? opts.az : 0.62, opts.el != null ? opts.el : 0.28)); firstFit = false; }
      else { const d = cam.position.distanceTo(controls.target); const dir = cam.position.clone().sub(controls.target).normalize(); const want = Math.min(Math.max(d, controls.minDistance), controls.maxDistance); cam.position.copy(nf.center.clone().add(dir.multiplyScalar(want))); }
      controls.update();
    }
    function setView(name) {
      const V = { front: [0, 0.18], right: [Math.PI / 2, 0.18], back: [Math.PI, 0.18], left: [-Math.PI / 2, 0.18], corner: [0.62, 0.3], top: [0.62, 1.3] }[name] || [0.62, 0.3];
      const from = cam.position.clone(), to = camPos(frame.center, fitDist(), V[0], V[1]);
      // move along a sphere for a smooth orbit
      const sFrom = new T.Spherical().setFromVector3(from.clone().sub(frame.center)), sTo = new T.Spherical().setFromVector3(to.clone().sub(frame.center));
      let dTheta = sTo.theta - sFrom.theta; while (dTheta > Math.PI) dTheta -= 2 * Math.PI; while (dTheta < -Math.PI) dTheta += 2 * Math.PI;
      anim = { t: 0, sFrom, dTheta, sTo };
      controls.autoRotate = false;
    }
    let userMoved = false;
    function resize() { const b = rect(); if (!b.width || !b.height) return; r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix();
      if (!userMoved && frame) { const dir = cam.position.clone().sub(frame.center).normalize(); cam.position.copy(frame.center.clone().add(dir.multiplyScalar(fitDist()))); } }
    const ro = new ResizeObserver(resize); ro.observe(container);
    function loop() {
      if (!alive) return;
      requestAnimationFrame(loop);
      if (anim) {
        anim.t = Math.min(1, anim.t + 0.035); const e = anim.t < .5 ? 2 * anim.t * anim.t : 1 - Math.pow(-2 * anim.t + 2, 2) / 2;
        const s = new T.Spherical(anim.sFrom.radius + (anim.sTo.radius - anim.sFrom.radius) * e, anim.sFrom.phi + (anim.sTo.phi - anim.sFrom.phi) * e, anim.sFrom.theta + anim.dTheta * e);
        cam.position.copy(frame.center.clone().add(new T.Vector3().setFromSpherical(s)));
        if (anim.t >= 1) anim = null;
      }
      controls.update();
      r.render(scene, cam);
    }
    canvas.addEventListener('wheel', () => { userMoved = true; }, { passive: true });
    canvas.addEventListener('pointerdown', () => { anim = null; userMoved = true; if (opts.stopOnTouch !== false) { controls.autoRotate = false; container.dispatchEvent(new CustomEvent('userrotate')); } });
    set(cfg); resize(); loop();
    return {
      set, setView,
      setAutoRotate(b) { controls.autoRotate = b; },
      get autoRotate() { return controls.autoRotate; },
      zoom(f) { userMoved = true; const dir = cam.position.clone().sub(controls.target); const d = Math.min(Math.max(dir.length() * f, controls.minDistance), controls.maxDistance); cam.position.copy(controls.target.clone().add(dir.normalize().multiplyScalar(d))); },
      dispose() { alive = false; ro.disconnect(); controls.dispose(); if (group) disposeGroup(group); r.dispose(); r.forceContextLoss && r.forceContextLoss(); }
    };
  };

  global.JPF3D = JPF3D;
})(window);
