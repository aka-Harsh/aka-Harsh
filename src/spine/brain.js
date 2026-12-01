/* =========================================================
   Spine, part 1: the plexus brain (points, edges, pulses)
   that dissolves into the cables
   ========================================================= */
import BD from '../data/brain.json';
import { clamp } from '../lib/util.js';
import { cssColor } from './common.js';

function b64(str, Ctor){ const bin = atob(str); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Ctor(u8.buffer); }
const B_POS = b64(BD.pos, Int16Array), B_KIND = b64(BD.kind, Uint8Array), B_EDGES = b64(BD.edges, Uint16Array), B_CHORDS = b64(BD.chords, Uint16Array);
export const B_TOP = BD.top, B_BOT = BD.bottom, B_CY = (BD.top + BD.bottom) / 2, B_H = BD.top - BD.bottom, B_W = BD.maxx - BD.minx;
const NTOT = BD.nN + BD.nD;
const P3 = i => [B_POS[i*3] / 8000, B_POS[i*3+1] / 8000, B_POS[i*3+2] / 8000];

// where the brain sits on the page (pixels), set by layoutBrain()
export const brain = {hx:0, hy:0, Spx:1, Sw:1};
export const unitToPx = (ux, uy, uz) => ({x: brain.hx + ux*brain.Spx, y: brain.hy - (uy - B_CY)*brain.Spx, z: uz*brain.Sw});

const SHARED_GLSL = `
  uniform float uIntro, uP, uTime, uSize, uPR, uYaw, uPitch, uScale, uCy;
  uniform vec3 uCenter, uInk, uSignal;
  mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
  mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
  vec3 spin(vec3 p){ return rotX(uPitch) * (rotY(uYaw) * (p - vec3(0., uCy, 0.))); }
  float depthF(vec3 r){ return clamp(r.z / 1.7 + .5, 0., 1.); }
`;

export function createBrain(scene){
  const uniforms = {
    uIntro:{value:0}, uP:{value:0}, uTime:{value:0}, uSize:{value:2}, uPR:{value:1},
    uYaw:{value:0}, uPitch:{value:0}, uScale:{value:1}, uCy:{value:B_CY}, uCenter:{value:new THREE.Vector3()},
    uInk:{value:cssColor('--ink')}, uSignal:{value:cssColor('--signal')}
  };
  // nodes and dust: they fire, then flow into the cables
  const pointMat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms,
    vertexShader: SHARED_GLSL + `
      attribute vec3 aTarget; attribute vec3 aScatter; attribute float aRand; attribute float aOrder; attribute float aKind;
      varying vec4 vCol;
      void main(){
        float d = clamp(uP*1.9 - aOrder*0.9, 0., 1.);
        float c = smoothstep(0., .4, d);
        vec3 pv = position * (1. + 0.07*c*sin(aRand*20.));
        vec3 r = spin(pv);
        vec3 home = uCenter + r * uScale;
        float ii = clamp(uIntro*1.25 - aRand*0.25, 0., 1.); ii = 1. - pow(1. - ii, 3.);
        vec3 p0 = mix(uCenter + aScatter * uScale, home, ii);
        float f = smoothstep(.35, 1., d);
        f = f*f*(3. - 2.*f);
        // sweep out and back, then down into the brain stem like a current
        vec3 ctrl = mix(p0, aTarget, .5) + vec3(-0.45 - aRand*0.45, 0.12 + aRand*0.22, (aRand - .5)*0.6) * uScale;
        vec3 p = mix(mix(p0, ctrl, f), mix(ctrl, aTarget, f), f);
        float lift = sin(f*3.14159);
        p += vec3(sin(aRand*40. + uTime*.8), cos(aRand*23. + uTime*.7), sin(aRand*31. + uTime*.5)) * lift * uScale * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        float df = depthF(r);
        float sz = aKind > 1.5 ? 3.4 : aKind > .5 ? 2.0 : 1.15;
        gl_PointSize = uSize * uPR * (20. / -mv.z) * sz * (0.75 + 0.35*df) * (1. - f*0.3);
        float tw = aKind > 1.5 ? smoothstep(.75, 1., sin(uTime*1.3 + aRand*40.)) : 0.;
        float fire = step(0.8, aRand) * sin(c*3.14159) + tw * (1. - c);
        vec3 col = mix(uInk, uSignal, clamp(fire + step(.88, aRand)*lift, 0., 1.));
        float a = (aKind > .5 ? (0.35 + 0.65*df) : (0.12 + 0.22*df)) * (0.2 + 0.8*ii) * (1. - smoothstep(.86, 1., f));
        vCol = vec4(col, a);
      }`,
    fragmentShader:`
      varying vec4 vCol;
      void main(){ vec2 c = gl_PointCoord - .5; float r = length(c); if (r > .5) discard; gl_FragColor = vec4(vCol.rgb, vCol.a * smoothstep(.5, .25, r)); }`
  });
  // the plexus: surface edges and long chords through the volume
  const lineMat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms,
    vertexShader: SHARED_GLSL + `
      attribute float aChord; varying float vA;
      void main(){
        vec3 r = spin(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(uCenter + r * uScale, 1.);
        float fade = 1. - smoothstep(.04, .5, uP);
        vA = (aChord > .5 ? .10 : .26) * (0.25 + 0.75*depthF(r)) * fade * smoothstep(.55, 1., uIntro);
      }`,
    fragmentShader:`
      uniform vec3 uInk; varying float vA;
      void main(){ gl_FragColor = vec4(uInk, vA); }`
  });
  // signals travelling along the connections
  const pulseMat = new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms,
    vertexShader: SHARED_GLSL + `
      attribute vec3 aB; attribute float aSpeed; attribute float aOff; varying float vA;
      void main(){
        float t = fract(uTime * aSpeed + aOff);
        vec3 r = spin(mix(position, aB, t));
        vec4 mv = modelViewMatrix * vec4(uCenter + r * uScale, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * uPR * (20. / -mv.z) * 4.2;
        vA = sin(t*3.14159) * (0.35 + 0.65*depthF(r)) * (1. - smoothstep(.0, .35, uP)) * smoothstep(.6, 1., uIntro);
      }`,
    fragmentShader:`
      uniform vec3 uSignal; varying float vA;
      void main(){ vec2 c = gl_PointCoord - .5; float r = length(c); if (r > .5) discard; float core = smoothstep(.22, .0, r); float halo = smoothstep(.5, .0, r) * .35; gl_FragColor = vec4(uSignal, vA * (core + halo)); }`
  });

  let points = null, lines = null, pulses = null;

  function dispose(){
    [points, lines, pulses].forEach(o => { if (o){ scene.remove(o); o.geometry.dispose(); } });
    points = lines = pulses = null;
  }

  // the brain lives in the left 20% of the page; returns the stem's bottom in pixels
  function layout(ctx){
    const {W, H, wpp, mobile} = ctx;
    const rail = mobile ? 44 : clamp(W * 0.2, 200, 320);
    brain.Spx = mobile ? (W * 0.6) / B_W : Math.min((rail * 0.98) / B_W, (H * 0.44) / B_H);
    brain.hx = mobile ? W * 0.5 : rail * 0.53 + 34;
    brain.hy = mobile ? H * 0.27 : H * 0.42;
    brain.Sw = brain.Spx * wpp;
    return brain.hy - (B_BOT - B_CY) * brain.Spx;
  }

  // points need the cables: each one flows into a random fibre
  function build(ctx, strands, renderer){
    const {mobile, px2w} = ctx;
    // points: every node, plus dust (thinned on phones)
    const keep = [];
    for (let i = 0; i < NTOT; i++){ if (i < BD.nN || !mobile || i % 2 === 0) keep.push(i); }
    const count = keep.length;
    const pos = new Float32Array(count*3), tgt = new Float32Array(count*3), sca = new Float32Array(count*3), rnd = new Float32Array(count), ord = new Float32Array(count), kd = new Float32Array(count);
    keep.forEach((i, k) => {
      const [x, y, z] = P3(i);
      pos[k*3] = x; pos[k*3+1] = y; pos[k*3+2] = z; kd[k] = B_KIND[i];
      rnd[k] = Math.random();
      const yN = clamp((y - B_BOT) / B_H, 0, 1), xN = clamp((x - BD.minx) / B_W, 0, 1);
      ord[k] = clamp(0.5*(1 - yN) + 0.35*xN + 0.15*Math.random(), 0, 1);
      const a = Math.random()*Math.PI*2, b = Math.acos(2*Math.random()-1), rr = 1.1 + Math.random()*1.4;
      sca[k*3] = rr*Math.sin(b)*Math.cos(a); sca[k*3+1] = rr*Math.cos(b); sca[k*3+2] = rr*Math.sin(b)*Math.sin(a)*0.5;
      const s = strands[Math.floor(Math.random() * strands.length)];
      const p = s.samples[Math.round(Math.pow(Math.random(), 1.6) * s.idxPart)];
      tgt[k*3] = p.x; tgt[k*3+1] = p.y; tgt[k*3+2] = p.z;
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aTarget', new THREE.BufferAttribute(tgt, 3));
    g.setAttribute('aScatter', new THREE.BufferAttribute(sca, 3));
    g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 1));
    g.setAttribute('aOrder', new THREE.BufferAttribute(ord, 1));
    g.setAttribute('aKind', new THREE.BufferAttribute(kd, 1));
    points = new THREE.Points(g, pointMat); points.frustumCulled = false; scene.add(points);

    // lines
    const nE = B_EDGES.length / 2, nC = B_CHORDS.length / 2;
    const lp = new Float32Array((nE + nC) * 6), lc = new Float32Array((nE + nC) * 2);
    const put = (arr, isChord, off) => { for (let e = 0; e < arr.length / 2; e++){ const a = P3(arr[e*2]), b = P3(arr[e*2+1]); const o = (off + e) * 6; lp.set(a, o); lp.set(b, o + 3); lc[(off + e)*2] = lc[(off + e)*2 + 1] = isChord; } };
    put(B_EDGES, 0, 0); put(B_CHORDS, 1, nE);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    lg.setAttribute('aChord', new THREE.BufferAttribute(lc, 1));
    lines = new THREE.LineSegments(lg, lineMat); lines.frustumCulled = false; scene.add(lines);

    // pulses along a random subset of connections
    const nP = mobile ? 70 : 170;
    const pa = new Float32Array(nP*3), pb = new Float32Array(nP*3), sp = new Float32Array(nP), of = new Float32Array(nP);
    for (let k = 0; k < nP; k++){
      const useChord = Math.random() < 0.45, arr = useChord ? B_CHORDS : B_EDGES, e = Math.floor(Math.random() * arr.length / 2);
      const flip = Math.random() < 0.5, a = P3(arr[e*2 + (flip ? 1 : 0)]), b = P3(arr[e*2 + (flip ? 0 : 1)]);
      pa.set(a, k*3); pb.set(b, k*3); sp[k] = (useChord ? 0.25 : 0.5) + Math.random() * 0.5; of[k] = Math.random();
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
    pg.setAttribute('aB', new THREE.BufferAttribute(pb, 3));
    pg.setAttribute('aSpeed', new THREE.BufferAttribute(sp, 1));
    pg.setAttribute('aOff', new THREE.BufferAttribute(of, 1));
    pulses = new THREE.Points(pg, pulseMat); pulses.frustumCulled = false; scene.add(pulses);

    uniforms.uCenter.value.copy(px2w(brain.hx, brain.hy, 0));
    uniforms.uScale.value = brain.Sw;
    uniforms.uPR.value = renderer.getPixelRatio();
    uniforms.uSize.value = mobile ? 1.9 : 2.0;
  }

  function applyColors(){
    uniforms.uInk.value.copy(cssColor('--ink')); uniforms.uSignal.value.copy(cssColor('--signal'));
  }

  return { uniforms, layout, build, dispose, applyColors, get pulses(){ return pulses; } };
}
