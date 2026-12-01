/* =========================================================
   Education: dotted globe with the Bangalore → Edinburgh route
   ========================================================= */
import { reduce, root, clamp, ss, onResize } from './lib/util.js';
import { GLOBE_DOTS } from './data/globe-dots.js';

const PLACES = {
  bangalore: {name:'Bangalore', lat:12.97, lon:77.59},
  edinburgh: {name:'Edinburgh', lat:55.95, lon:-3.19}
};

// returns a focus(key) function for the accordion, or null without WebGL
export function initGlobe(){
  const cv = document.getElementById('globe');
  if (!window.THREE) return null;
  let r2;
  try { r2 = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true}); } catch (e) { return null; }
  r2.setClearColor(0x000000, 0);
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0, 4.4);
  const grp = new THREE.Group(); sc.add(grp);
  const css = n => new THREE.Color(getComputedStyle(root).getPropertyValue(n).trim() || '#000');
  const ll = (lat, lon, r) => { const phi = (90 - lat) * Math.PI/180, th = (lon + 180) * Math.PI/180; return new THREE.Vector3(-Math.sin(phi)*Math.cos(th)*r, Math.cos(phi)*r, Math.sin(phi)*Math.sin(th)*r); };

  const baseMat = new THREE.MeshBasicMaterial({color:css('--surface')});
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(0.995, 64, 48), baseMat));
  // land dots
  const bin = atob(GLOBE_DOTS), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  const ll16 = new Int16Array(u8.buffer); const nDots = ll16.length / 2;
  const dpos = new Float32Array(nDots*3);
  for (let i = 0; i < nDots; i++){ const v = ll(ll16[i*2]/100, ll16[i*2+1]/100, 1.001); dpos[i*3] = v.x; dpos[i*3+1] = v.y; dpos[i*3+2] = v.z; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
  const dotMat = new THREE.PointsMaterial({color:css('--muted'), size:0.016, sizeAttenuation:true, transparent:true, opacity:0.85});
  grp.add(new THREE.Points(dg, dotMat));
  // route arc (great circle, lifted)
  const A = ll(PLACES.bangalore.lat, PLACES.bangalore.lon, 1), Bv = ll(PLACES.edinburgh.lat, PLACES.edinburgh.lon, 1);
  const pts = [];
  const omega = A.angleTo(Bv);
  for (let i = 0; i <= 80; i++){
    const t = i/80, s1 = Math.sin((1-t)*omega)/Math.sin(omega), s2 = Math.sin(t*omega)/Math.sin(omega);
    const p = A.clone().multiplyScalar(s1).add(Bv.clone().multiplyScalar(s2)).normalize().multiplyScalar(1 + 0.22*Math.sin(Math.PI*t));
    pts.push(p);
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const arcGeo = new THREE.TubeGeometry(curve, 160, 0.007, 6, false);
  const sigMat = new THREE.MeshBasicMaterial({color:css('--signal')});
  const inkMat = new THREE.MeshBasicMaterial({color:css('--ink')});
  const arc = new THREE.Mesh(arcGeo, inkMat); grp.add(arc);
  const pk = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), sigMat); grp.add(pk);
  const markers = {};
  for (const k in PLACES){
    const p = ll(PLACES[k].lat, PLACES[k].lon, 1.004);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 12), sigMat); m.position.copy(p); grp.add(m);
    const lab = document.createElement('span'); lab.className = 'g-lab'; lab.textContent = PLACES[k].name; cv.parentNode.appendChild(lab);
    markers[k] = {p, lab};
  }
  let rotY = 0, rotX = 0, tgtY = null, tgtX = null, dragging = false, lastX = 0, lastY = 0, visible = false, arcStart = -1, focusKey = null;
  function aimAt(v){ const a = Math.atan2(-v.x, v.z); const z2 = -v.x*Math.sin(a) + v.z*Math.cos(a); return [a, Math.atan2(v.y, z2) * 0.85]; }
  const mid = A.clone().add(Bv).normalize();
  [rotY, rotX] = aimAt(mid);
  const globeFocus = key => {
    focusKey = key;
    const v = key ? markers[key].p : mid;
    const [a, b] = aimAt(v);
    let d = a - rotY; d = Math.atan2(Math.sin(d), Math.cos(d));
    tgtY = rotY + d; tgtX = b;
    for (const k in markers) markers[k].lab.classList.toggle('on', k === key);
  };
  globeFocus('edinburgh');
  cv.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; lastY = e.clientY; tgtY = tgtX = null; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!dragging) return; rotY += (e.clientX - lastX) * 0.008; rotX = clamp(rotX + (e.clientY - lastY) * 0.006, -1.1, 1.1); lastX = e.clientX; lastY = e.clientY; });
  const end = () => { dragging = false; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  function size(){ const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; r2.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r2.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  size(); onResize(size);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { baseMat.color.copy(css('--surface')); dotMat.color.copy(css('--muted')); sigMat.color.copy(css('--signal')); inkMat.color.copy(css('--ink')); });
  new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (visible){ if (arcStart < 0) arcStart = performance.now(); requestAnimationFrame(loop); } }), {threshold:0.15}).observe(cv);
  const proj = new THREE.Vector3(), wp = new THREE.Vector3();
  let lastT = 0;
  function loop(t){
    if (!visible) return;
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0); lastT = t;
    if (tgtY !== null){ rotY += (tgtY - rotY) * 0.06; rotX += (tgtX - rotX) * 0.06; if (Math.abs(tgtY - rotY) < 0.001) { tgtY = tgtX = null; } }
    else if (!dragging && !reduce) rotY += dt * 0.05;
    grp.rotation.set(rotX, rotY, 0, 'XYZ');
    const pr = reduce ? 1 : clamp((t - arcStart) / 1800, 0, 1);
    arcGeo.setDrawRange(0, Math.floor(ss(pr) * 160) * 6 * 6);
    const pt = reduce ? 0.5 : ((t / 2600) % 1);
    pk.visible = pr >= 1 && !reduce;
    pk.position.copy(curve.getPointAt(pt));
    const w = cv.clientWidth, h = cv.clientHeight;
    grp.updateMatrixWorld();
    for (const k in markers){
      wp.copy(markers[k].p).applyMatrix4(grp.matrixWorld);
      proj.copy(wp).project(cam);
      const front = wp.z > 0.05;
      markers[k].lab.style.opacity = front ? 1 : 0;
      markers[k].lab.style.left = ((proj.x + 1) / 2 * w) + 'px';
      markers[k].lab.style.top = ((1 - proj.y) / 2 * h) + 'px';
    }
    r2.render(sc, cam);
    requestAnimationFrame(loop);
  }
  return globeFocus;
}
