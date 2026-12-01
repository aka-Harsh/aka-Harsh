/* =========================================================
   Skills: a 3D neural network, plus certificate checkpoints
   (content: content/skills.json, content/certificates.json)
   ========================================================= */
import skills from '../content/skills.json';
import CERTS from '../content/certificates.json';
import { reduce, clamp, ss, onResize, afterFonts, phEl } from './lib/util.js';
import { MONO, chipEl } from './lib/chips.js';

export function initSkills(){
  const AREAS = skills.areas, SK = skills.skills, OUT = skills.appliedIn;
  const stage = document.getElementById('nn3d'), layer = document.getElementById('nnLayer'), panel = document.getElementById('nnPanel'), certsEl = document.getElementById('certs');

  // graph
  const nodes = [];
  AREAS.forEach((n, i) => nodes.push({layer:0, i, name:n}));
  SK.forEach((s, i) => nodes.push({layer:1, i, name:s[0]}));
  OUT.forEach((o, i) => nodes.push({layer:2, i, name:o[0]}));
  const byName = (l, n) => nodes.find(x => x.layer === l && x.name === n);
  const E = [];
  SK.forEach(s => s[1].forEach(a => E.push({a:nodes[a], b:byName(1, s[0])})));
  OUT.forEach(o => o[2].forEach(sn => E.push({a:byName(1, sn), b:byName(2, o[0])})));
  function connected(n){
    const hotN = new Set([n]), hotE = new Set();
    const walk = (node, dir) => E.forEach(e => { const from = dir > 0 ? e.a : e.b, to = dir > 0 ? e.b : e.a; if (from === node){ hotE.add(e); if (!hotN.has(to)){ hotN.add(to); walk(to, dir); } } });
    walk(n, 1); walk(n, -1);
    return {hotN, hotE};
  }

  // certificate checkpoints, as a moving row
  const makeCard = (c, clone) => {
    const el = document.createElement('article'); el.className = 'cert';
    if (clone) el.setAttribute('aria-hidden', 'true'); else el.tabIndex = 0;
    const ck = document.createElement('span'); ck.className = 'ck'; ck.textContent = 'checkpoint_' + String(CERTS.indexOf(c) + 1).padStart(2, '0');
    const sc = document.createElement('span'); sc.className = 'scan'; sc.setAttribute('aria-hidden', 'true');
    const k = document.createElement('span'); k.className = 'k'; k.textContent = c.category;
    const h = document.createElement('h4'); h.appendChild(c.name ? document.createTextNode(c.name) : phEl('[Certificate name]'));
    const meta = document.createElement('span'); meta.className = 'meta'; meta.appendChild(c.issuer ? document.createTextNode(c.issuer) : phEl('[Issuer, date]'));
    const st = document.createElement('div'); st.className = 'stack'; c.skills.forEach(n => st.appendChild(chipEl(n)));
    const a = document.createElement('a'); a.href = c.verify; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Verify'; if (clone) a.tabIndex = -1;
    el.append(sc, ck, k, h, meta, st, a); certsEl.appendChild(el);
    // chips that aren't nodes in the network (e.g. "DBMS") are listed but can't light up
    const on = () => highlightSet(new Set(c.skills.map(n => byName(1, n)).filter(Boolean)), c.category, c.skills);
    el.addEventListener('mouseenter', on); el.addEventListener('focusin', on);
    el.addEventListener('mouseleave', () => restore()); el.addEventListener('focusout', () => restore());
  };
  [0, 1, 2].forEach(copy => CERTS.forEach(c => makeCard(c, copy > 0)));
  (function marquee(){
    const view = certsEl.parentNode, wrap = document.getElementById('certMarquee');
    let off = 0, setW = 0, paused = false, last = 0, nudge = 0, visibleM = false;
    const measure = () => { const cards = certsEl.children; if (cards.length > CERTS.length) setW = cards[CERTS.length].offsetLeft - cards[0].offsetLeft; };
    measure(); onResize(measure); afterFonts(measure);
    view.addEventListener('mouseenter', () => { paused = true; });
    view.addEventListener('mouseleave', () => { paused = false; });
    view.addEventListener('focusin', () => { paused = true; });
    view.addEventListener('focusout', () => { paused = false; });
    const step = d => { const card = certsEl.children[0]; nudge += d * (card ? card.offsetWidth + 16 : 300); if (!visibleM) tick(performance.now()); };
    wrap.querySelector('.prev').addEventListener('click', () => step(-1));
    wrap.querySelector('.next').addEventListener('click', () => step(1));
    function tick(now){
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      if (!paused && !reduce) off += 38 * dt;
      if (nudge){ const mv = nudge * Math.min(1, dt * 9 || 1); off += mv; nudge -= mv; if (Math.abs(nudge) < 0.5){ off += nudge; nudge = 0; } }
      if (setW > 0){ off = ((off % setW) + setW) % setW; }
      certsEl.style.transform = 'translateX(' + (-off) + 'px)';
      if (visibleM) requestAnimationFrame(tick);
    }
    new IntersectionObserver(es => es.forEach(e => { const was = visibleM; visibleM = e.isIntersecting; if (visibleM && !was){ last = 0; requestAnimationFrame(tick); } }), {threshold:0}).observe(wrap);
  })();

  // panel
  function renderPanel(n, hotN){
    panel.textContent = '';
    const P = (label, val) => { const p = document.createElement('p'); const k = document.createElement('span'); k.className = 'k'; k.textContent = label + ' '; p.append(k, val); panel.appendChild(p); };
    if (!n){ const p = document.createElement('p'); p.className = 'k'; p.textContent = 'Select a node to trace its connections.'; panel.appendChild(p); return; }
    const names = l => Array.from(hotN).filter(m => m.layer === l).map(m => m.name);
    const h = document.createElement('p'); h.className = 'h3'; h.textContent = n.name; panel.appendChild(h);
    if (n.layer === 0) P('Skills:', names(1).join(', '));
    if (n.layer === 1){ P('Area:', names(0).join(', ')); P('Applied in:', names(2).join(', ') || 'Developed as a personal skill'); }
    if (n.layer === 2){ P('Skills used:', names(1).join(', ')); const a = document.createElement('a'); a.href = OUT[n.i][1]; a.textContent = OUT[n.i][1] === '#work' ? 'See it in Work' : 'See it in Projects'; const p = document.createElement('p'); p.appendChild(a); panel.appendChild(p); }
  }

  // HTML badges for every node
  nodes.forEach(n => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'nb l' + n.layer;
    const d = document.createElement('span'); d.className = 'dot'; d.setAttribute('aria-hidden', 'true');
    if (n.layer === 1) d.textContent = MONO[n.name] || n.name.slice(0, 2);
    const l = document.createElement('span'); l.className = 'lab'; l.textContent = n.name;
    b.append(d, l);
    b.setAttribute('aria-label', ['Area', 'Skill', 'Applied in'][n.layer] + ': ' + n.name);
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', e => { e.stopPropagation(); select(n, true); });
    b.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches && !pinned) select(n, false); });
    layer.appendChild(b); n.btn = b;
  });
  let sel = null, pinned = false, hot = null;
  function applyHot(hotN, hotE){
    hot = hotN ? {hotN, hotE} : null;
    stage.classList.toggle('focus', !!hotN);
    nodes.forEach(m => m.btn.classList.toggle('hot', !!hotN && hotN.has(m)));
  }
  function select(n, pin){
    sel = n; pinned = pin || pinned;
    const {hotN, hotE} = connected(n);
    nodes.forEach(m => m.btn.setAttribute('aria-pressed', m === n ? 'true' : 'false'));
    applyHot(hotN, hotE); renderPanel(n, hotN);
  }
  function highlightSet(set, label, allNames){
    const hotN = new Set(set), hotE = new Set();
    E.forEach(e => { if (set.has(e.a) || set.has(e.b)){ hotE.add(e); hotN.add(e.a); hotN.add(e.b); } });
    nodes.forEach(m => m.btn.setAttribute('aria-pressed', 'false'));
    applyHot(hotN, hotE);
    panel.textContent = ''; const h = document.createElement('p'); h.className = 'h3'; h.textContent = label; panel.appendChild(h);
    const p = document.createElement('p'); const k = document.createElement('span'); k.className = 'k'; k.textContent = 'Covers: '; p.append(k, (allNames || Array.from(set).map(n => n.name)).join(', ')); panel.appendChild(p);
  }
  function restore(){ if (sel) select(sel, pinned); else { applyHot(null); renderPanel(null); } }
  stage.addEventListener('mouseleave', () => { if (!pinned){ sel = null; applyHot(null); renderPanel(null); } });
  renderPanel(null);

  // 3D scene
  const cv = document.getElementById('nnGl');
  let r3 = null;
  try { if (window.THREE) r3 = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); } catch (e) { r3 = null; }
  if (!r3){
    // fallback: plain grouped list
    stage.classList.add('no-gl'); cv.remove(); layer.style.position = 'static';
    nodes.forEach(n => { n.btn.style.position = 'static'; n.btn.style.margin = '4px'; });
    return;
  }
  r3.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 2, 0.1, 100);
  const world = new THREE.Group(); sc.add(world);
  const ex = 3.5;
  const pos = new Map();
  const nA = AREAS.length, nS = SK.length, nO = OUT.length;
  nodes.forEach(n => {
    let v;
    if (n.layer === 0) v = new THREE.Vector3(-ex, 2.2 - n.i * (4.4 / (nA - 1)), 0.2);
    else if (n.layer === 2) v = new THREE.Vector3(ex, 1.8 - n.i * (3.6 / (nO - 1)), 0.2);
    else { const row = Math.floor(n.i / 3), col = n.i % 3; v = new THREE.Vector3((col - 1) * 0.95, 2.75 - row * 0.5, (1 - col) * 0.75 + ((n.i * 7) % 5 - 2) * 0.06); }
    pos.set(n, v);
  });
  // glow texture
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.45)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
  const BONE = new THREE.Color('#EDE6E1'), SIG = new THREE.Color('#FF7A14'), EMB = new THREE.Color('#FFB341');
  // edges as thin glowing tubes
  E.forEach(e => {
    const A = pos.get(e.a), B = pos.get(e.b);
    const mid = A.clone().add(B).multiplyScalar(0.5); mid.z += 0.9;
    e.curve = new THREE.QuadraticBezierCurve3(A, mid, B);
    e.mat = new THREE.MeshBasicMaterial({color:BONE.clone(), transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending});
    e.mesh = new THREE.Mesh(new THREE.TubeGeometry(e.curve, 32, 0.0075, 4, false), e.mat);
    world.add(e.mesh);
  });
  // node glows
  nodes.forEach(n => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, color:BONE.clone(), transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending}));
    const base = n.layer === 1 ? 0.55 : 0.4; s.userData.base = base; s.scale.set(base, base, 1);
    s.position.copy(pos.get(n)); world.add(s); n.glow = s;
  });
  // signal pulses
  const PULSES = 46, pulses = [];
  for (let k = 0; k < PULSES; k++){
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, color:EMB.clone(), transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending}));
    s.scale.set(0.18, 0.18, 1); world.add(s); pulses.push({s, e:null, off:Math.random()});
  }
  let W3 = 1, H3 = 1, dist = 10, visible = false, asmStart = -1, yaw = 0, pitch = 0, dragYaw = 0, dragPitch = 0, mxn = 0, myn = 0, dragging = false, lx = 0, ly = 0;
  function size(){
    W3 = stage.clientWidth; H3 = stage.clientHeight; if (!W3) return;
    r3.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r3.setSize(W3, H3, false);
    cam.aspect = W3 / H3;
    const halfW = ex + 2.0, halfH = 3.3;
    const t = Math.tan(cam.fov * Math.PI / 360);
    dist = Math.max(halfW / (t * cam.aspect), halfH / t) / 0.9;
    cam.position.set(0, 0, dist); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  const measure = () => nodes.forEach(n => { n.bw = n.btn.offsetWidth; });
  size(); measure(); onResize(() => { size(); measure(); }); afterFonts(measure);
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); mxn = (e.clientX - r.left) / r.width * 2 - 1; myn = (e.clientY - r.top) / r.height * 2 - 1; if (dragging){ dragYaw = clamp(dragYaw + (e.clientX - lx) * 0.0048, -0.72, 0.72); dragPitch = clamp(dragPitch + (e.clientY - ly) * 0.0036, -0.36, 0.36); lx = e.clientX; ly = e.clientY; } });
  stage.addEventListener('pointerleave', () => { if (dragging) return; mxn = 0; myn = 0; dragYaw = 0; dragPitch = 0; });
  cv.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); });
  const endDrag = e => { dragging = false; const r = stage.getBoundingClientRect(); if (e && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)){ mxn = myn = dragYaw = dragPitch = 0; } };
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('click', () => { if (pinned){ pinned = false; sel = null; nodes.forEach(m => m.btn.setAttribute('aria-pressed', 'false')); applyHot(null); renderPanel(null); } });
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible){ if (asmStart < 0) asmStart = performance.now(); requestAnimationFrame(loop); } }), {threshold:0.1}).observe(stage);
  const v = new THREE.Vector3(), camDir = new THREE.Vector3();
  function loop(now){
    if (!visible) return;
    const t = now / 1000;
    const asm = reduce ? 1 : clamp((now - asmStart) / 1600, 0, 1);
    yaw += ((reduce ? 0 : mxn * 0.17 + Math.sin(t * 0.25) * 0.07) + dragYaw - yaw) * 0.07;
    pitch += ((reduce ? 0 : myn * 0.08) + dragPitch - pitch) * 0.07;
    world.rotation.set(pitch, yaw, 0);
    world.updateMatrixWorld();
    // nodes fly in from depth, staggered by layer
    nodes.forEach(n => {
      const k = ss(clamp(asm * 1.6 - n.layer * 0.25 - (n.i % 6) * 0.03, 0, 1));
      const p = pos.get(n);
      n.glow.position.set(p.x * (0.4 + 0.6 * k), p.y * (0.4 + 0.6 * k), p.z - (1 - k) * 6);
      const isHot = hot && hot.hotN.has(n);
      const targetOp = (hot ? (isHot ? 0.95 : 0.12) : 0.55) * k;
      n.glow.material.opacity += (targetOp - n.glow.material.opacity) * 0.15;
      n.glow.material.color.lerp(isHot ? SIG : BONE, 0.15);
      const sc2 = n.glow.userData.base * (isHot ? 1.5 : 1); n.glow.scale.set(sc2, sc2, 1);
      // project to place the HTML badge
      v.copy(n.glow.position).applyMatrix4(world.matrixWorld);
      const dz = cam.position.distanceTo(v);
      v.project(cam);
      const x = (v.x + 1) / 2 * W3, y = (1 - v.y) / 2 * H3;
      const s = clamp(dist / dz, 0.7, 1.35);
      const b = n.btn;
      const dotHalf = (n.layer === 1 ? 15 : 8) * s;
      const offX = n.layer === 0 ? -((n.bw || 0) * s) + dotHalf : -dotHalf;
      b.style.transform = `translate(${x + offX}px, ${y - dotHalf}px) scale(${s})`;
      b.style.zIndex = String(1000 - Math.round(dz * 50));
      b.style.visibility = k > 0.05 ? 'visible' : 'hidden';
    });
    // edges fade in once nodes arrive
    const ea = ss(clamp((asm - 0.55) / 0.45, 0, 1));
    E.forEach(e => {
      const isHot = hot && hot.hotE.has(e);
      const target = (hot ? (isHot ? 0.95 : 0.05) : 0.32) * ea;
      e.mat.opacity += (target - e.mat.opacity) * 0.15;
      e.mat.color.lerp(isHot ? SIG : BONE, 0.15);
    });
    // forward-pass signals
    const pool = hot ? Array.from(hot.hotE) : E;
    pulses.forEach((pl, k) => {
      if (reduce || asm < 1 || !pool.length){ pl.s.material.opacity = 0; return; }
      if (!pl.e || !pool.includes(pl.e)) pl.e = pool[(k * 7 + Math.floor(t)) % pool.length];
      const ph = (t * 0.45 + pl.off) % 1;
      if (ph < 0.02) pl.e = pool[Math.floor(Math.random() * pool.length)];
      const q = ss(ph);
      pl.s.position.copy(pl.e.curve.getPoint(q));
      pl.s.material.opacity = Math.sin(ph * Math.PI) * (hot ? 1 : 0.8);
    });
    r3.render(sc, cam);
    requestAnimationFrame(loop);
  }
}

/* =========================================================
   Pipe that carries skills down into the checkpoints
   ========================================================= */
export function initPipe(){
  const flow = document.getElementById('skillsFlow'), x = document.getElementById('xfer');
  const top = flow.querySelector('.nn3d-scroll'), bot = flow.querySelector('.marquee');
  function place(){
    if (innerWidth < 1000){ x.style.display = 'none'; document.getElementById('mqBus').style.setProperty('--jx', '50%'); return; }
    const F = flow.getBoundingClientRect(), A = top.getBoundingClientRect(), B = bot.getBoundingClientRect();
    const right = Math.min(A.right, B.right) - F.left;
    x.style.display = 'block';
    x.style.left = (right - 72) + 'px';
    x.style.top = (A.bottom - F.top - 6) + 'px';
    x.style.height = Math.max(0, B.top + 45 - A.bottom + 6) + 'px';
    const bus = document.getElementById('mqBus'), BR = bus.getBoundingClientRect();
    const jx = (right - 72 + 8) - (BR.left - F.left);
    bus.style.setProperty('--jx', clamp(jx, 0, BR.width) + 'px');
  }
  place(); onResize(place); afterFonts(place); addEventListener('load', place);
  const hot = on => x.classList.toggle('hot', on);
  document.getElementById('certs').addEventListener('mouseover', () => hot(true));
  document.getElementById('certs').addEventListener('mouseout', () => hot(false));
  document.getElementById('nn3d').addEventListener('click', () => { hot(true); setTimeout(() => hot(false), 1500); });
}
