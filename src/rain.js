/* =========================================================
   Background: token rain in the site's colours
   ========================================================= */
import { reduce, root, onResize } from './lib/util.js';

export function initRain(){
  const cv = document.getElementById('rain'), ctx = cv.getContext('2d');
  const WORDS = ['model','loss','epoch','ResNet50','FPN','tensor','embedding','token','gradient','Python','Java','Spring','React','MySQL','JWT','query','vector','retrieve','attention','weights','batch','deepfake','fraud','Ethereum','layer','softmax','relu','dataset','train','eval','precision','recall','0','1','inference','pipeline'];
  let W, H, cols = [], dpr = 1, last = 0, ink = '#5F5853', sig = '#FF7A14';
  const STEP = 26, LINE = 17;
  function colors(){ const cs = getComputedStyle(root); ink = cs.getPropertyValue('--muted').trim() || ink; sig = cs.getPropertyValue('--signal').trim() || sig; }
  function stream(){ let s = ''; while (s.length < 140) s += WORDS[Math.floor(Math.random()*WORDS.length)] + '   '; return s; }
  function setup(){
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = cv.clientHeight || innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.ceil(W / STEP);
    cols = Array.from({length:n}, (_, i) => ({x: i*STEP + 8, y: Math.random() * H * 1.5 - H, v: 18 + Math.random()*34, s: stream(), hot: Math.random() < 0.08, len: 10 + Math.floor(Math.random()*16)}));
    colors();
    if (reduce) draw(0);
  }
  function draw(dt){
    ctx.clearRect(0, 0, W, H);
    ctx.font = '12px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (const c of cols){
      c.y += c.v * dt;
      const total = c.len * LINE;
      if (c.y - total > H){ c.y = -Math.random()*H*0.5; c.s = stream(); c.hot = Math.random() < 0.08; c.v = 18 + Math.random()*34; }
      const headIdx = Math.floor(c.y / LINE);
      for (let k = 0; k < c.len; k++){
        const y = (headIdx - k) * LINE;
        if (y < -LINE || y > H + LINE) continue;
        const ch = c.s[((headIdx - k) % c.s.length + c.s.length) % c.s.length];
        if (ch === ' ') continue;
        const a = (1 - k / c.len);
        ctx.globalAlpha = (k === 0 ? 0.26 : 0.11) * a;
        ctx.fillStyle = (k === 0 && c.hot) ? sig : ink;
        ctx.fillText(ch, c.x, y);
      }
    }
    ctx.globalAlpha = 1;
  }
  function loop(t){
    requestAnimationFrame(loop);
    if (t - last < 33) return;
    const dt = Math.min(0.08, (t - last) / 1000 || 0); last = t;
    draw(dt);
  }
  setup();
  onResize(setup);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { colors(); if (reduce) draw(0); });
  if (!reduce) requestAnimationFrame(loop);
}
