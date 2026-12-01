/* =========================================================
   Contact: a 3D hand that cycles through gestures
   (rigged hand model: WebXR Input Profiles "generic-hand", MIT licence,
   served from public/models/generic-hand.glb)
   ========================================================= */
import { reduce, onResize } from './lib/util.js';

const HAND_URL = 'models/generic-hand.glb';

export function initHand(){
  const box = document.getElementById('handBox'), cv = document.getElementById('handGl'), cap = document.getElementById('handCap');
  if (!box || !window.THREE || !THREE.GLTFLoader) { if (box) box.remove(); return; }
  let r;
  try { r = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); } catch (e) { box.remove(); return; }
  r.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 0.6, 0.01, 10);
  const D = Math.PI / 180;
  const HOLD = 3.5, TRANS = 1.5;
  const FIST = [[-80,-95,-55], [-82,-95,-55], [-84,-95,-55], [-86,-95,-55]];
  const G = [
    {name:'hello', f:[[0,0,0],[0,0,0],[0,0,0],[0,0,0]], s:[6,0,-5,-11], th:[0,0], to:[0,0,0], view:[0.15, 0], wave:1},
    {name:'thumbs up', f:FIST, s:[0,0,0,0], th:[0,0], to:[0,0,20], view:[0.5, 1.4]},
    {name:'peace', f:[[0,0,0],[0,0,0],FIST[2],FIST[3]], s:[12,-12,0,0], th:[-30,-40], to:[30,0,0], view:[0.12, -0.08]}
  ];
  const FING = ['index', 'middle', 'ring', 'pinky'];
  let gi = 0, since = 0, last = 0, visible = false, ready = false, trans = null;
  let B = {}, REST = {}, pivot, root, CH, SM = null;
  const root0 = document.documentElement;
  const ink = () => new THREE.Color(getComputedStyle(root0).getPropertyValue('--ink').trim() || '#EDE6E1');
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const g = x.createRadialGradient(16,16,0,16,16,16); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.5,'rgba(255,255,255,.85)'); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0,0,32,32); return new THREE.CanvasTexture(c); })();
  // points: mesh vertices, dense dust across every triangle, a faint plexus, and a few amber sparks
  let NV = 0, ND = 0, vPos, dustW, dustI, lineI, sparkI, off, nodes, dust, lines, spark, rnd;
  function buildCloud(mesh){
    const geo = mesh.geometry, idx = geo.index.array; NV = geo.attributes.position.count;
    vPos = new Float32Array(NV * 3);
    const tris = idx.length / 3, per = 5; ND = tris * per;
    dustI = new Uint16Array(ND * 3); dustW = new Float32Array(ND * 3);
    for (let t = 0, k = 0; t < tris; t++) for (let j = 0; j < per; j++, k++){ let a = Math.random(), b = Math.random(); if (a + b > 1){ a = 1 - a; b = 1 - b; } dustI.set([idx[t*3], idx[t*3+1], idx[t*3+2]], k * 3); dustW.set([1 - a - b, a, b], k * 3); }
    const mkPts = (n, size, op) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({map:dotTex, color:ink(), size, sizeAttenuation:true, transparent:true, opacity:op, depthWrite:false})); p.frustumCulled = false; sc.add(p); return p; };
    dust = mkPts(ND, 0.0021, 0.62);
    nodes = mkPts(NV, 0.0034, 0.95);
    const seen = new Set(), E = [];
    for (let t = 0; t < tris; t++) for (const [a, b] of [[idx[t*3], idx[t*3+1]], [idx[t*3+1], idx[t*3+2]], [idx[t*3+2], idx[t*3]]]){ const key = a < b ? a * 65536 + b : b * 65536 + a; if (!seen.has(key) && Math.random() < 0.6){ seen.add(key); E.push(a, b); } }
    lineI = new Uint16Array(E);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(E.length * 3), 3));
    lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color:ink(), transparent:true, opacity:.13, depthWrite:false})); lines.frustumCulled = false; sc.add(lines);
    sparkI = Array.from({length:50}, () => Math.floor(Math.random() * NV));
    spark = mkPts(sparkI.length, 0.0062, 0.8); spark.material.color.set('#FFB341'); spark.material.blending = THREE.AdditiveBlending;
    // every point gets its own scatter direction and timing for the transitions
    const N = NV + ND; off = new Float32Array(N * 3); rnd = new Float32Array(N);
    for (let i = 0; i < N; i++){ const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, q = Math.sqrt(1 - u * u), d = 0.012 + Math.pow(Math.random(), 1.6) * 0.07; off[i*3] = q * Math.cos(a) * d; off[i*3+1] = u * d; off[i*3+2] = q * Math.sin(a) * d * 0.7; rnd[i] = Math.random(); }
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { const c = ink(); nodes.material.color.copy(c); dust.material.color.copy(c); lines.material.color.copy(c); });
  }
  new THREE.GLTFLoader().load(HAND_URL, g => {
    root = g.scene; let mesh;
    root.traverse(o => { if (o.isSkinnedMesh){ mesh = o; o.frustumCulled = false; o.visible = false; } });
    if (!mesh){ box.remove(); return; }
    SM = mesh;
    mesh.skeleton.bones.forEach(b => { B[b.name] = b; REST[b.name] = {p:b.position.clone(), q:b.quaternion.clone()}; });
    CH = {
      thumb:['thumb-metacarpal','thumb-phalanx-proximal','thumb-phalanx-distal','thumb-tip'],
      index:['index-finger-metacarpal','index-finger-phalanx-proximal','index-finger-phalanx-intermediate','index-finger-phalanx-distal','index-finger-tip'],
      middle:['middle-finger-metacarpal','middle-finger-phalanx-proximal','middle-finger-phalanx-intermediate','middle-finger-phalanx-distal','middle-finger-tip'],
      ring:['ring-finger-metacarpal','ring-finger-phalanx-proximal','ring-finger-phalanx-intermediate','ring-finger-phalanx-distal','ring-finger-tip'],
      pinky:['pinky-finger-metacarpal','pinky-finger-phalanx-proximal','pinky-finger-phalanx-intermediate','pinky-finger-phalanx-distal','pinky-finger-tip']
    };
    const up = REST['middle-finger-tip'].p.clone().sub(REST['wrist'].p).normalize();
    const back = new THREE.Vector3(0, 1, 0).applyQuaternion(REST['wrist'].q); back.sub(up.clone().multiplyScalar(back.dot(up))).normalize();
    const right = new THREE.Vector3().crossVectors(up, back);
    const R = new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1)).multiply(new THREE.Matrix4().makeBasis(right, up, back).transpose());
    root.quaternion.setFromRotationMatrix(R);
    pivot = new THREE.Group(); sc.add(pivot); pivot.add(root);
    root.updateMatrixWorld(true);
    const wrist = new THREE.Vector3(); B['wrist'].getWorldPosition(wrist); root.position.sub(wrist);
    buildCloud(mesh);
    ready = true; size();
  }, undefined, () => box.remove());
  function finger(name, bends, spread, opp){
    const ch = CH[name]; let C = new THREE.Quaternion();
    if (opp) opp.forEach(([a, ang]) => { const ax = new THREE.Vector3(...a).applyQuaternion(REST[ch[0]].q).applyQuaternion(C).normalize(); C = new THREE.Quaternion().setFromAxisAngle(ax, ang * D).multiply(C); });
    let pos = REST[ch[0]].p.clone();
    B[ch[0]].position.copy(pos); B[ch[0]].quaternion.copy(C.clone().multiply(REST[ch[0]].q));
    for (let k = 1; k < ch.length; k++){
      pos = pos.clone().add(REST[ch[k]].p.clone().sub(REST[ch[k-1]].p).applyQuaternion(C));
      if (k < ch.length - 1){
        const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(REST[ch[k]].q).applyQuaternion(C).normalize();
        let Bq = new THREE.Quaternion().setFromAxisAngle(ax, (bends[k-1] || 0) * D);
        if (k === 1 && spread){ const ay = new THREE.Vector3(0, 1, 0).applyQuaternion(REST[ch[k]].q).applyQuaternion(C).normalize(); Bq = Bq.multiply(new THREE.Quaternion().setFromAxisAngle(ay, spread * D)); }
        C = Bq.multiply(C);
      }
      B[ch[k]].position.copy(pos); B[ch[k]].quaternion.copy(C.clone().multiply(REST[ch[k]].q));
    }
  }
  // pose the bones for gesture g at time t (the wave adds motion), and return the camera aim for it
  function pose(g, t){
    const wav = g.wave && !reduce ? 1 : 0;
    FING.forEach((n, k) => { const b = g.f[k].slice(); if (wav) b[0] += Math.sin(t * 7 + k * 0.6) * 6; finger(n, b, g.s[k]); });
    finger('thumb', g.th, 0, [[[0, 1, 0], g.to[0]], [[1, 0, 0], g.to[1]], [[0, 0, 1], g.to[2]]]);
    pivot.rotation.set(0, g.view[0] + (reduce ? 0 : Math.sin(t * 0.6) * 0.06), g.view[1] + (wav ? Math.sin(t * 7) * 0.28 : 0));
    return new THREE.Vector3(0, 0.085, 0).applyEuler(new THREE.Euler(0, g.view[0], g.view[1]));
  }
  const tv = new THREE.Vector3();
  // skin the hidden mesh and write world positions of vertices (and dust) into the given arrays
  function skin(vOut, dOut){
    pivot.updateMatrixWorld(true); SM.skeleton.update();
    for (let i = 0; i < NV; i++){ SM.boneTransform(i, tv); tv.applyMatrix4(SM.matrixWorld); vOut[i*3] = tv.x; vOut[i*3+1] = tv.y; vOut[i*3+2] = tv.z; }
    for (let k = 0; k < ND; k++){
      const a = dustI[k*3] * 3, b = dustI[k*3+1] * 3, c = dustI[k*3+2] * 3, wa = dustW[k*3], wb = dustW[k*3+1], wc = dustW[k*3+2];
      dOut[k*3] = vOut[a] * wa + vOut[b] * wb + vOut[c] * wc; dOut[k*3+1] = vOut[a+1] * wa + vOut[b+1] * wb + vOut[c+1] * wc; dOut[k*3+2] = vOut[a+2] * wa + vOut[b+2] * wb + vOut[c+2] * wc;
    }
  }
  function syncExtras(vp, scatter){
    const lp = lines.geometry.attributes.position.array;
    for (let k = 0; k < lineI.length; k++){ const v = lineI[k] * 3; lp[k*3] = vp[v]; lp[k*3+1] = vp[v+1]; lp[k*3+2] = vp[v+2]; }
    lines.geometry.attributes.position.needsUpdate = true;
    lines.material.opacity = 0.13 * Math.pow(Math.max(0, 1 - scatter * 3), 2);
    const sp = spark.geometry.attributes.position.array;
    sparkI.forEach((v, k) => { sp[k*3] = vp[v*3]; sp[k*3+1] = vp[v*3+1]; sp[k*3+2] = vp[v*3+2]; });
    spark.geometry.attributes.position.needsUpdate = true;
  }
  const look = new THREE.Vector3();
  function aimCam(a){ cam.position.set(a.x, a.y + 0.01, 0.6); look.copy(a); cam.lookAt(look); }
  function size(){ const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  onResize(size);
  cap.textContent = 'Thank you for visiting'; cap.classList.add('on');
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible){ last = 0; requestAnimationFrame(loop); } }), {threshold:0}).observe(box);
  function startTransition(t){
    const vp = nodes.geometry.attributes.position.array, dp = dust.geometry.attributes.position.array;
    const A = new Float32Array(NV * 3), Ad = new Float32Array(ND * 3); A.set(vp); Ad.set(dp);
    const aimA = cam.position.clone(); aimA.y -= 0.01; aimA.z = 0;
    gi = (gi + 1) % G.length;
    const aimB = pose(G[gi], t);
    const Bv = new Float32Array(NV * 3), Bd = new Float32Array(ND * 3); skin(Bv, Bd);
    trans = {t:0, A, Ad, Bv, Bd, aimA, aimB};
  }
  function loop(now){
    if (!visible) return;
    requestAnimationFrame(loop);
    if (!ready) return;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const t = now / 1000;
    const vp = nodes.geometry.attributes.position.array, dp = dust.geometry.attributes.position.array;
    if (!trans){
      since += dt;
      if (since > HOLD && !reduce){ since = 0; startTransition(t); }
      else {
        aimCam(pose(G[gi], t));
        skin(vPos, dp); vp.set(vPos);
        nodes.geometry.attributes.position.needsUpdate = true; dust.geometry.attributes.position.needsUpdate = true;
        syncExtras(vp, 0);
        spark.material.opacity = reduce ? 0.5 : 0.45 + 0.4 * Math.sin(t * 2.2);
      }
    }
    if (trans){
      // each dot leaves the old sign, scatters, and lands in the new one on its own schedule,
      // so the new hand emerges out of the cloud the way the old one dissolved
      trans.t = Math.min(1, trans.t + dt / TRANS);
      const T = trans.t, sw = T * 2.2;
      const cs = Math.cos(sw), sn = Math.sin(sw);
      const move = (A, Bt, out, n, base) => {
        for (let i = 0; i < n; i++){
          const j = base + i, u = Math.min(1, Math.max(0, (T - rnd[j] * 0.38) / 0.62));
          const e = u * u * (3 - 2 * u), s = Math.sin(u * Math.PI);
          const ox = off[j*3], oy = off[j*3+1], oz = off[j*3+2];
          const rx = ox * cs + oz * sn, rz = -ox * sn + oz * cs;
          out[i*3] = A[i*3] + (Bt[i*3] - A[i*3]) * e + rx * s;
          out[i*3+1] = A[i*3+1] + (Bt[i*3+1] - A[i*3+1]) * e + oy * s;
          out[i*3+2] = A[i*3+2] + (Bt[i*3+2] - A[i*3+2]) * e + rz * s;
        }
      };
      move(trans.A, trans.Bv, vp, NV, 0);
      move(trans.Ad, trans.Bd, dp, ND, NV);
      nodes.geometry.attributes.position.needsUpdate = true; dust.geometry.attributes.position.needsUpdate = true;
      syncExtras(vp, Math.sin(T * Math.PI));
      const k = T * T * (3 - 2 * T);
      aimCam(trans.aimA.clone().lerp(trans.aimB, k));
      spark.material.opacity = 0.35 + 0.45 * Math.sin(T * Math.PI);
      if (T >= 1){ trans = null; since = 0; }
    }
    r.render(sc, cam);
  }
}
