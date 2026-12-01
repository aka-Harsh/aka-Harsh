/* =========================================================
   Spine: a plexus brain that dissolves into cables.
   One renderer and scene for brain.js and cables.js.
   ========================================================= */
import { reduce, root, clamp, onResize, afterFonts, isMobile } from '../lib/util.js';
import { isCoverDone } from '../cover.js';
import { placeNodes, getNodes } from './section-nodes.js';
import { createBrain } from './brain.js';
import { createCables } from './cables.js';

export function initSpine(){
  const canvas = document.getElementById('gl');
  let renderer = null;
  try { if (window.THREE) renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true}); } catch (e) { renderer = null; }
  if (!renderer){
    root.classList.add('no-gl');
    placeNodes().forEach(n => n.el.classList.add('live'));
    onResize(() => { placeNodes().forEach(n => n.el.classList.add('live')); });
    return;
  }
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const FOV = 35, CAM_Z = 20;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400); camera.position.set(0, 0, CAM_Z);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd6c9c2, 0.95));
  const dirL = new THREE.DirectionalLight(0xffffff, 0.85); dirL.position.set(-6, 9, 12); scene.add(dirL);
  const ctx = {W:1, H:1, visH:1, wpp:1, mobile:false};
  ctx.px2w = (x, y, z) => new THREE.Vector3((x - ctx.W/2) * ctx.wpp, ctx.visH/2 - y * ctx.wpp, z || 0);

  const brain = createBrain(scene);
  const cables = createCables(scene);
  let built = false;

  function build(){
    brain.dispose(); cables.dispose();
    ctx.W = innerWidth; ctx.H = canvas.clientHeight || innerHeight; ctx.mobile = isMobile();
    ctx.visH = 2 * CAM_Z * Math.tan(FOV * Math.PI / 360); ctx.wpp = ctx.visH / ctx.H;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(ctx.W, ctx.H, false);
    camera.aspect = ctx.W / ctx.H; camera.updateProjectionMatrix();
    const nodes = placeNodes();
    const stemBottomPx = brain.layout(ctx);
    const strands = cables.build(ctx, nodes, stemBottomPx);
    brain.build(ctx, strands, renderer);
    built = true;
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { cables.applyColors(); brain.applyColors(); });

  let mx = 0, my = 0, smx = 0, smy = 0;
  if (!reduce) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, {passive:true});
  let lastW = 0, lastH = 0;
  function maybeRebuild(force){ const w = innerWidth, h = canvas.clientHeight || innerHeight; if (!force && w === lastW && Math.abs(h - lastH) < 2){ placeNodes(); return; } lastW = w; lastH = h; build(); }
  onResize(() => maybeRebuild(false));
  addEventListener('load', () => maybeRebuild(true));
  afterFonts(() => maybeRebuild(true));
  maybeRebuild(true);

  const U = brain.uniforms;
  let lastFrame = 0, Pd = 1, brainStart = -1;
  function frame(){
    requestAnimationFrame(frame);
    if (!built) return;
    const H = ctx.H;
    const now = performance.now(), t = now / 1000, scrollTop = scrollY;
    const dt = Math.min(0.1, (now - (lastFrame || now)) / 1000); lastFrame = now;
    if (brainStart < 0 && isCoverDone()) brainStart = now;
    const intro = reduce ? 1 : (brainStart < 0 ? 0 : clamp((now - brainStart) / 2000, 0, 1));
    const ie = intro < .5 ? 4 * intro * intro * intro : 1 - Math.pow(-2 * intro + 2, 3) / 2;
    smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
    // dissolving follows the scroll closely; re-forming (scrolling back up) takes about 2 seconds
    const Pt = clamp(scrollTop / (H * 0.6), 0, 1);
    if (reduce) Pd = Pt;
    else if (Pt > Pd) Pd += (Pt - Pd) * (1 - Math.exp(-dt * 10));
    else Pd = Math.max(Pt, Pd - dt * 0.5);
    if (ie < 1) Pd = Math.min(Pd, Pt);
    const P = Pd;
    U.uIntro.value = ie; U.uP.value = P; U.uTime.value = reduce ? 0 : t;
    U.uYaw.value = -0.35 + (reduce ? 0 : smx * 0.32 + Math.sin(t * 0.22) * 0.2);
    U.uPitch.value = 0.08 + (reduce ? 0 : smy * 0.12);
    brain.pulses.visible = !reduce;
    camera.position.y = -scrollTop * ctx.wpp;
    const lead = H * (0.3 + 0.3 * clamp((scrollTop - H * 0.6) / (H * 0.6), 0, 1));
    const revealY = scrollTop + lead;
    const nodes = getNodes();
    const live = cables.update({P, ie, now, t, dt, revealY, nodeCount: nodes.length, wpp: ctx.wpp});
    nodes.forEach((n, k) => n.el.classList.toggle('live', live[k]));
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
