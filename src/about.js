/* =========================================================
   About: copy, photo, facts, links and rotating highlight numbers
   (content: content/profile.json)
   ========================================================= */
import profile from '../content/profile.json';
import { reduce, el, asset } from './lib/util.js';

export function renderAbout(){
  const a = profile.about, L = profile.links;
  document.getElementById('aboutLede').textContent = a.lede;
  document.getElementById('aboutBody').textContent = a.body;

  const links = document.getElementById('heroLinks');
  [['Download CV', L.cv], ['GitHub', L.github], ['LinkedIn', L.linkedin]].forEach(([t, href]) => { const x = el('a', '', links, t); x.href = href; x.target = '_blank'; x.rel = 'noopener'; });

  const photo = document.getElementById('mePhoto');
  if (a.photo){ const img = el('img', '', photo); img.src = asset(a.photo); img.alt = 'Harsh Mehta'; img.decoding = 'async'; }
  else el('span', '', photo, '[your photo]');

  const facts = document.getElementById('facts');
  a.facts.forEach(([k, v]) => { el('dt', '', facts, k); el('dd', '', facts, v); });

  const ul = document.getElementById('metrics');
  profile.metrics.forEach(stats => { const li = el('li', '', ul); li.dataset.stats = JSON.stringify(stats); });
}

/* ---------- highlight numbers that keep rotating ---------- */
export function initMetrics(){
  const tiles = Array.from(document.querySelectorAll('#metrics li'));
  const sets = tiles.map(li => {
    const stats = JSON.parse(li.dataset.stats);
    li.setAttribute('aria-label', stats.map(s => s[0] + ' ' + s[1]).join('; '));
    const els = stats.map(([n, t], k) => { const d = document.createElement('div'); d.className = 'stat'; if (k) d.setAttribute('aria-hidden', 'true'); const b = document.createElement('b'); b.textContent = n; const sp = document.createElement('span'); sp.textContent = t; d.append(b, sp); li.appendChild(d); return d; });
    const dots = document.createElement('span'); dots.className = 'dots'; dots.setAttribute('aria-hidden', 'true');
    const ds = stats.map((_, k) => { const i = document.createElement('i'); if (!k) i.className = 'on'; dots.appendChild(i); return i; });
    li.appendChild(dots);
    let cur = 0;
    return {els, ds, step(){ els[cur].setAttribute('aria-hidden', 'true'); ds[cur].classList.remove('on'); cur = (cur + 1) % els.length; els[cur].removeAttribute('aria-hidden'); ds[cur].classList.add('on'); }};
  });
  if (reduce) return;
  setInterval(() => { if (!document.hidden) sets.forEach(t => t.step()); }, 3600);
}
