/* =========================================================
   Spine, part 2: cables from the brain stem down the page,
   one peeling off to each section node, the rest ending at Contact
   ========================================================= */
import { reduce, clamp, ss, isMobile } from '../lib/util.js';
import { cssColor } from './common.js';
import { B_BOT, unitToPx } from './brain.js';

function findIdxFrom(arr, v, from){
  if (arr[from] > v) return from;
  let lo = from, hi = arr.length - 1;
  while (lo < hi){ const mid = (lo + hi + 1) >> 1; if (arr[mid] <= v) lo = mid; else hi = mid - 1; }
  return lo;
}

export function createCables(scene){
  const cableMat = new THREE.MeshStandardMaterial({color:cssColor('--cable'), roughness:0.42, metalness:0});
  const tipMat = new THREE.MeshBasicMaterial({color:cssColor('--signal')});
  function glowTexture(){
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(64,64,0,64,64,64);
    const e = cssColor('--ember'), s = cssColor('--signal');
    const rgba = (col, a) => `rgba(${Math.round(col.r*255)},${Math.round(col.g*255)},${Math.round(col.b*255)},${a})`;
    g.addColorStop(0, rgba(e, .95)); g.addColorStop(.25, rgba(s, .45)); g.addColorStop(1, rgba(s, 0));
    x.fillStyle = g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
  }
  const glowMat = new THREE.SpriteMaterial({map:glowTexture(), transparent:true, depthWrite:false});
  const tipGeo = new THREE.SphereGeometry(1, 12, 10);

  let strands = [], junctions = [], pings = [], ringMat = null;

  function dispose(){
    strands.forEach(s => { scene.remove(s.mesh); scene.remove(s.tip); (s.pulsesS || []).forEach(p => scene.remove(p.g)); s.geo.dispose(); });
    strands = [];
    junctions.forEach(j => scene.remove(j.g)); junctions = [];
    pings.forEach(g => scene.remove(g)); pings = [];
  }

  function build(ctx, nodes, stemBottomPx){
    const {W, H, visH, wpp, mobile, px2w} = ctx;
    // parallel fibres from the brain stem, gently wavering down the page;
    // the rightmost fibres peel off to each section, the rest end at Contact
    const N = mobile ? 10 : 16;
    const gap = mobile ? 3.2 : 9;
    const stemX = unitToPx(-0.26, 0, 0).x;
    const laneC = mobile ? 20 : stemX;
    const ends = nodes.map(n => ({x:n.x, y:n.y}));
    const contact = ends[ends.length - 1];
    const nBranch = ends.length - 1;
    const roots = [];
    for (let i = 0; i < N; i++){ const a = (i / N) * Math.PI * 2; roots.push(unitToPx(-0.26 + 0.085 * Math.cos(a), B_BOT + 0.05, 0.085 * Math.sin(a))); }
    roots.sort((p, q) => p.x - q.x);
    roots.forEach((st, rank) => {
      const laneX = laneC + (rank - (N - 1) / 2) * gap;
      const phase = rank * 1.7, zLane = (rank / (N - 1) - 0.5) * 0.3;
      const bi = N - 1 - rank;
      let end, nodeIdx, hub = null;
      const nHub = N - nBranch;
      if (bi < nBranch){ end = ends[bi]; nodeIdx = bi; }
      else {
        // remaining fibres turn toward Contact in nested, slightly scattered L-shapes:
        // the rightmost fibre turns highest, so they never cross, and they only meet at the dot
        const gapY = mobile ? 6 : 11;
        const turnY = contact.y - (rank - (nHub - 1) / 2) * gapY + ((rank * 37) % 7 - 3) * (mobile ? 0.6 : 1.4);
        hub = {turnY, bend: ((rank * 53) % 9 - 4) * (mobile ? 0.6 : 1.3)};
        end = {x:contact.x, y:contact.y}; nodeIdx = ends.length - 1;
      }
      const pts = [[st.x, st.y, st.z]];
      pts.push([st.x + (laneX - st.x) * 0.5, st.y + H * 0.04, st.z * 0.5]);
      const laneY = Math.max(st.y + H * 0.1, stemBottomPx + H * 0.08);
      pts.push([laneX, laneY, zLane]);
      const laneP = pts.length - 1;
      const stopY = (hub ? hub.turnY - 120 : end.y - 170);
      let y = laneY + 240;
      const amp = mobile ? 3 : 12;
      while (y < stopY){ pts.push([laneX + Math.sin(y * 0.0026 + phase) * amp, y, zLane]); y += 220; }
      if (hub){
        const ty = hub.turnY, cx = end.x, cy = end.y;
        const runL = laneX + 18, runR = cx - (mobile ? 22 : 48);
        pts.push([laneX + Math.sin(ty * 0.0026 + phase) * 2, ty - (mobile ? 46 : 80), zLane]);
        pts.push([laneX + (mobile ? 6 : 12), ty - (mobile ? 8 : 14), zLane]);
        pts.push([runL + (runR - runL) * 0.35, ty + hub.bend, zLane * 0.7]);
        pts.push([runL + (runR - runL) * 0.72, ty - hub.bend * 0.8, zLane * 0.4]);
        pts.push([runR, ty + (cy - ty) * 0.25, 0]);
        pts.push([cx, cy, 0]);
      } else {
        if (end.y - 72 > laneY + 10) pts.push([laneX + (end.x - laneX) * 0.15, end.y - 72, zLane]);
        pts.push([end.x - 30, end.y - 5, zLane * 0.3]);
        pts.push([end.x, end.y, 0]);
      }
      const wpts = pts.map(p => px2w(p[0], p[1], p[2]));
      const curve = new THREE.CatmullRomCurve3(wpts, false, 'centripetal');
      const lenPx = curve.getLength() / wpp;
      const segs = Math.round(clamp(lenPx / 10, 80, 2600)), radial = 6;
      const radiusPx = ((mobile ? 1.3 : 1.6) + ((rank * 7) % 5) * (mobile ? 0.1 : 0.18)) * 1.18;
      const geo = new THREE.TubeGeometry(curve, segs, radiusPx * wpp, radial, false);
      const mesh = new THREE.Mesh(geo, cableMat); mesh.visible = false; scene.add(mesh);
      const samples = curve.getSpacedPoints(segs);
      let idxLane = 0, best = Infinity;
      for (let k = 0; k < samples.length; k++){ const dd = samples[k].distanceToSquared(wpts[laneP]); if (dd < best){ best = dd; idxLane = k; } }
      const ypx = new Float32Array(samples.length);
      for (let k = 0; k < samples.length; k++) ypx[k] = (visH/2 - samples[k].y) / wpp;
      for (let k = idxLane + 1; k < ypx.length; k++) if (ypx[k] < ypx[k-1]) ypx[k] = ypx[k-1];
      const idxPart = Math.min(segs, idxLane + Math.round((H * 0.12) / (lenPx / segs)));
      const tip = new THREE.Group();
      const core = new THREE.Mesh(tipGeo, tipMat); core.scale.setScalar((mobile ? 2.6 : 3.2) * wpp);
      const glow = new THREE.Sprite(glowMat); const gs = (mobile ? 26 : 34) * wpp; glow.scale.set(gs, gs, 1);
      tip.add(glow, core); tip.visible = false; scene.add(tip);
      strands.push({mesh, geo, samples, ypx, segs, radial, tip, phase, nodeIdx, idxLane, idxPart, lenPx, pulsesS: [], fan: false, delay: ((rank * 0.37) % 1) * 0.12});
    });

    // two expanding rings that ping out from the Contact node
    if (!ringMat){
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
      const g = x.createRadialGradient(64, 64, 40, 64, 64, 62); g.addColorStop(0, 'rgba(255,179,65,0)'); g.addColorStop(.55, 'rgba(255,179,65,.9)'); g.addColorStop(1, 'rgba(255,122,20,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      ringMat = new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
    }
    pings = [0, 1].map(() => { const g = new THREE.Sprite(ringMat.clone()); g.visible = false; g.position.copy(px2w(contact.x, contact.y, 0)); scene.add(g); return g; });
    return strands;
  }

  // grow each cable toward the reveal line; returns which section nodes are lit
  function update({P, ie, now, t, dt, revealY, nodeCount, wpp}){
    const live = Array.from({length:nodeCount}, () => false);
    const ease = reduce ? 1 : 1 - Math.exp(-dt * 9);
    for (const s of strands){
      const gr = ss(clamp((P - 0.2 - s.delay) / 0.5, 0, 1));
      let target = gr < 1 ? gr * s.idxLane : Math.max(s.idxLane, findIdxFrom(s.ypx, revealY, s.idxLane));
      if (ie < 1) target = 0;
      if (s.cur === undefined) s.cur = target;
      s.cur += (target - s.cur) * ease;
      const idx = Math.round(s.cur);
      if (idx < 1){ s.mesh.visible = false; s.tip.visible = false; s.pulsesS.forEach(p => p.g.visible = false); continue; }
      s.mesh.visible = true;
      s.geo.setDrawRange(0, Math.min(idx, s.segs) * s.radial * 6);
      const done = idx >= s.segs;
      if (done) live[s.nodeIdx] = true;
      s.tip.visible = !done || s.fan;
      if (!done){ s.tip.position.copy(s.samples[Math.min(idx, s.segs)]); if (!reduce) s.tip.scale.setScalar(1 + 0.18 * Math.sin(now * 0.006 + s.phase)); }
      else if (s.fan){ s.tip.position.copy(s.samples[s.segs]); s.tip.scale.setScalar(reduce ? 1.3 : 1.25 + 0.35 * Math.sin(now * 0.004 + s.phase * 2.3)); }
      const reach = Math.min(idx, s.segs);
      s.pulsesS.forEach(pl => {
        if (reduce || reach < s.idxLane + 20){ pl.g.visible = false; return; }
        const span = reach - s.idxLane;
        const u = ((t * 55) / span + pl.off) % 1;
        pl.g.position.copy(s.samples[s.idxLane + Math.floor(u * span)]);
        pl.g.material.opacity = 1;
        pl.g.visible = true;
      });
    }
    const allIn = false;
    pings.forEach((g, k) => {
      if (!allIn || reduce){ g.visible = false; return; }
      const ph = (t / 2.2 + k * 0.5) % 1;
      const sz = (isMobile() ? 14 : 22) * (1 + ph * 3.2) * wpp;
      g.visible = true; g.scale.set(sz, sz, 1); g.material.opacity = (1 - ph) * 0.9;
    });
    // junction collars glow once the fibres have reached them
    let reachY = 0;
    for (const s of strands){ const ix = Math.min(Math.round(s.cur || 0), s.segs); if (ix > s.idxLane) reachY = Math.max(reachY, s.ypx[ix]); }
    junctions.forEach((j, k) => { const on = reachY >= j.y; j.g.visible = on; if (on && !reduce){ const sc = (1 + 0.12 * Math.sin(t * 2 + k)) * (isMobile() ? 26 : 40) * wpp; j.g.scale.set(sc, sc, 1); } });
    return live;
  }

  function applyColors(){
    cableMat.color.copy(cssColor('--cable')); tipMat.color.copy(cssColor('--signal'));
    glowMat.map.dispose(); glowMat.map = glowTexture(); glowMat.needsUpdate = true;
  }

  return { build, update, dispose, applyColors };
}
