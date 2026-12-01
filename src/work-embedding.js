/* =========================================================
   Work: four roles as clusters in an embedding space, joined by a path
   (content: content/roles.json)
   ========================================================= */
import ROLES_JSON from '../content/roles.json';
import { reduce, clamp, onResize } from './lib/util.js';
import { chipEl } from './lib/chips.js';

export function initWork(){
  const ROLES = ROLES_JSON.map(r => Object.assign({}, r, {pbr:[r.problem, r.built, r.result]}));
  const scroller = document.getElementById('tlScroller'), stage = document.getElementById('lstage'), cardsEl = document.getElementById('lCards'), idxEl = document.getElementById('lIndex'), labsEl = document.getElementById('lLabels');
  const mk = (tag, cls, parent, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };
  const cards = ROLES.map((r, i) => {
    const c = mk('article', 'l-card', cardsEl); c.setAttribute('aria-label', r.title + ', ' + r.co);
    mk('p', 'lk', c, 'cluster ' + (i + 1) + ' of ' + ROLES.length);
    mk('p', 's-when', c, r.when); mk('h3', '', c, r.title); mk('p', 's-org', c, r.org);
    const m = mk('p', 's-metric', c); mk('b', '', m, r.metric[0]); mk('span', '', m, r.metric[1]);
    const dl = mk('dl', 'pbr', c); ['Problem', 'Built', 'Result'].forEach((k, j) => { mk('dt', '', dl, k); mk('dd', '', dl, r.pbr[j]); });
    const st = mk('div', 'stack', c); r.stack.forEach(n => st.appendChild(chipEl(n)));
    return c;
  });
  const idx = ROLES.map((r, i) => { const li = mk('li', '', idxEl); mk('code', '', li, 'C' + (i + 1)); li.append(r.co + ' ' + r.year); mk('i', '', li); return li; });
  const labs = ROLES.map((r, i) => mk('div', 'l-lab', labsEl, 'C' + (i + 1) + '  ' + r.co));
  let active = -1;
  function setActive(i){
    if (i === active) return; active = i;
    cards.forEach((c, j) => c.classList.toggle('on', j === i));
    idx.forEach((l, j) => l.classList.toggle('on', j === i));
    labs.forEach((l, j) => l.classList.toggle('on', j === i));
  }
  let fTarget = 0;
  function update(){
    if (innerWidth < 880){ cards.forEach(c => c.classList.add('on')); return; }
    const R = scroller.getBoundingClientRect();
    const p = clamp(-R.top / (R.height - innerHeight), 0, 1);
    fTarget = p * (ROLES.length - 1);
    setActive(Math.min(ROLES.length - 1, Math.round(fTarget)));
  }
  addEventListener('scroll', () => requestAnimationFrame(update), {passive:true});
  onResize(update); update();

  // 3D: each role is a cluster in an embedding space, joined by a lit trajectory
  const cv = document.getElementById('layGl');
  let rL = null;
  try { if (window.THREE) rL = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); } catch (e) { rL = null; }
  if (!rL){ cv.remove(); return; }
  rL.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(42, 2, 0.1, 100);
  const BONE = new THREE.Color('#EDE6E1'), SIG = new THREE.Color('#FF7A14'), EMB = new THREE.Color('#FFB341');
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.3,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,64,64); return new THREE.CanvasTexture(c); })();
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const CENTRES = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(3.0, 0.9, -4.2), new THREE.Vector3(0.4, -0.5, -8.6), new THREE.Vector3(3.6, 0.5, -13.2)];
  const COUNTS = [220, 380, 560, 820], RADII = [0.62, 0.82, 1.02, 1.25];
  // faint background of the latent space
  {
    const bg = [];
    for (let k = 0; k < 1600; k++) bg.push(new THREE.Vector3((Math.random() - 0.3) * 14, (Math.random() - 0.5) * 7, 4 - Math.random() * 22));
    sc.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(bg), new THREE.PointsMaterial({map:tex, color:BONE.clone(), size:0.05, transparent:true, opacity:.28, depthWrite:false, blending:THREE.AdditiveBlending})));
  }
  const clusters = ROLES.map((r, i) => {
    const g = new THREE.Group(); g.position.copy(CENTRES[i]); sc.add(g);
    const pts = [], R = RADII[i];
    // a slightly flattened, swirling cloud: denser and wider for each role
    for (let k = 0; k < COUNTS[i]; k++){
      const a = Math.random() * Math.PI * 2, rr = Math.abs(gauss()) * R * 0.6;
      const sw = rr * 2.2;
      pts.push(new THREE.Vector3(Math.cos(a + sw) * rr * 1.25, gauss() * R * 0.22 + Math.sin(a * 2) * 0.05, Math.sin(a + sw) * rr));
    }
    const core = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({map:tex, color:BONE.clone().lerp(EMB, i / 3 * 0.6), size:0.085, transparent:true, opacity:.5, depthWrite:false, blending:THREE.AdditiveBlending}));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, color:EMB.clone(), transparent:true, opacity:.15, depthWrite:false, blending:THREE.AdditiveBlending}));
    glow.scale.set(R * 3.2, R * 3.2, 1);
    g.add(glow, core);
    g.rotation.x = 0.35; g.rotation.z = (i % 2 ? -1 : 1) * 0.18;
    return {g, core, glow, R};
  });
  // the career trajectory through the space
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(-2.2, -0.4, 2.6)].concat(CENTRES).concat([new THREE.Vector3(5.2, 1.0, -16.2)]), false, 'centripetal');
  const PSEG = 400, pathPts = path.getSpacedPoints(PSEG);
  const tubeGeo = new THREE.TubeGeometry(path, PSEG, 0.009, 5, false);
  const dimTube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({color:BONE.clone(), transparent:true, opacity:.16, depthWrite:false}));
  const litTube = new THREE.Mesh(tubeGeo.clone(), new THREE.MeshBasicMaterial({color:SIG.clone(), transparent:true, opacity:.95, depthWrite:false, blending:THREE.AdditiveBlending}));
  sc.add(dimTube, litTube);
  // where each cluster sits along the path (0..1)
  const tAt = CENTRES.map(cn => { let best = 0, bd = Infinity; pathPts.forEach((p, k) => { const d = p.distanceToSquared(cn); if (d < bd){ bd = d; best = k; } }); return best / PSEG; });
  const probe = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, color:EMB.clone(), transparent:true, opacity:1, depthWrite:false, blending:THREE.AdditiveBlending}));
  probe.scale.set(.42, .42, 1); sc.add(probe);
  const sparks = Array.from({length:14}, (_, k) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, color:EMB.clone(), transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending})); s.scale.set(.14, .14, 1); sc.add(s); return {s, off:k / 14}; });
  let W = 1, H = 1, f = 0, visible = false, mxn = 0, myn = 0, smx = 0, smy = 0, last = 0;
  function size(){ W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return; rL.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rL.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  size(); onResize(size);
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); mxn = (e.clientX - r.left) / r.width * 2 - 1; myn = (e.clientY - r.top) / r.height * 2 - 1; });
  stage.addEventListener('pointerleave', () => { mxn = myn = 0; });
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible){ last = 0; requestAnimationFrame(loop); } }), {threshold:0}).observe(stage);
  const v = new THREE.Vector3(), look = new THREE.Vector3(), camP = new THREE.Vector3(), fwd = new THREE.Vector3();
  const lerpT = x => { const i = Math.min(Math.floor(x), tAt.length - 2), fr = x - i; return tAt[i] + (tAt[i + 1] - tAt[i]) * fr; };
  function loop(now){
    if (!visible || innerWidth < 880) return;
    const t = now / 1000, dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    f += (fTarget - f) * (reduce ? 1 : 0.07);
    smx += (mxn - smx) * 0.06; smy += (myn - smy) * 0.06;
    const tp = lerpT(clamp(f, 0, ROLES.length - 1));
    // camera keeps a fixed offset from the current point on the path, so the active cluster sits right of centre
    const here = path.getPointAt(tp);
    camP.copy(here).add(v.set(1.9 + smx * 0.45, 2.0 - smy * 0.3 + Math.sin(t * 0.3) * 0.05, 3.4));
    cam.position.lerp(camP, reduce ? 1 : 0.12);
    look.copy(here).add(v.set(-1.1, 0.1, -0.5));
    cam.lookAt(look);
    // trajectory lit up to where you are
    litTube.geometry.setDrawRange(0, Math.floor(tp * PSEG) * 5 * 6);
    probe.position.copy(here);
    if (!reduce) probe.scale.setScalar(0.38 + 0.08 * Math.sin(t * 3));
    clusters.forEach((C, i) => {
      const d = i - f, near = Math.max(0, 1 - Math.abs(d));
      const passed = d < -0.6 ? clamp(1 + (d + 0.6) * 1.8, 0.15, 1) : 1;
      C.core.material.opacity = (0.32 + 0.6 * near) * passed;
      C.core.material.size = 0.055 + 0.03 * near;
      C.core.material.color.copy(BONE).lerp(EMB, 0.25 + 0.65 * near);
      C.glow.material.opacity = (0.06 + 0.22 * near) * passed;
      if (!reduce) C.g.rotation.y += dt * (0.05 + 0.1 * near);
      v.copy(CENTRES[i]); v.y += C.R * 0.75; v.project(cam);
      const lab = labs[i];
      lab.style.transform = 'translate(' + ((v.x + 1) / 2 * W - 30) + 'px,' + ((1 - v.y) / 2 * H - 14) + 'px)';
      lab.style.opacity = v.z < 1 ? String(passed * (0.45 + 0.55 * near)) : '0';
    });
    sparks.forEach(p => {
      if (reduce){ p.s.material.opacity = 0; return; }
      const ph = (t * 0.12 + p.off) % 1, q = Math.min(1, tp + ph * 0.35);
      p.s.position.copy(path.getPointAt(q));
      p.s.material.opacity = Math.sin(ph * Math.PI) * 0.9;
    });
    rL.render(sc, cam);
    requestAnimationFrame(loop);
  }
}
