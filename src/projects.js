/* =========================================================
   Projects: cards (content: content/projects.json, diagrams in src/diagrams/)
   and packets running along each diagram's flows
   ========================================================= */
import projects from '../content/projects.json';
import { reduce, ss, svgEl, el, asset } from './lib/util.js';

const DIAGRAMS = import.meta.glob('./diagrams/*.svg', { query: '?raw', import: 'default', eager: true });

export function renderProjects(){
  const grid = document.getElementById('projGrid');
  projects.items.forEach(p => {
    const card = el('article', 'proj', grid);
    el('span', 'scan', card).setAttribute('aria-hidden', 'true');
    card.insertAdjacentHTML('beforeend', DIAGRAMS['./diagrams/' + p.diagram + '.svg'] || '');
    el('h3', '', card, p.title);
    el('p', '', card, p.description);
    if (p.metric) el('p', 'metric', card, p.metric);
    el('div', 'tags', card, p.tags);
    const links = el('div', 'links', card);
    // report: "" shows a dashed placeholder link, null hides it, a URL or a path in public/ links to it
    if (p.report === '') { const a = el('a', 'todo', links, projects.reportLabel); a.href = '#'; a.setAttribute('aria-disabled', 'true'); }
    else if (p.report) { const a = el('a', '', links, projects.reportLabel); a.href = /^https?:/.test(p.report) ? p.report : asset(p.report); a.target = '_blank'; a.rel = 'noopener'; }
    if (p.code) { const a = el('a', '', links, 'Code'); a.href = p.code; a.target = '_blank'; a.rel = 'noopener'; }
  });
}

export function initProjects(){
  document.querySelectorAll('svg.mv').forEach(svg => {
    const flows = Array.from(svg.querySelectorAll('.mv-flow[data-s]')).map(p => {
      const g = svgEl('circle', {r:7, class:'mv-pkg'}, svg), c = svgEl('circle', {r:3, class:'mv-pk'}, svg);
      g.style.display = c.style.display = 'none';
      return {p, s:+p.dataset.s, len:p.getTotalLength(), g, c};
    });
    if (!flows.length || reduce) return;
    const stages = Math.max(...flows.map(f => f.s)) + 1, STAGE = 900, CYCLE = stages * STAGE + 500;
    let running = false, start = 0, until = 0, hovered = false;
    function tick(now){
      const t = now - start;
      if (!hovered && t > until){ running = false; flows.forEach(f => f.g.style.display = f.c.style.display = 'none'); return; }
      const ct = t % CYCLE, st = Math.floor(ct / STAGE), q = ss((ct % STAGE) / STAGE);
      flows.forEach(f => { const on = f.s === st; f.g.style.display = f.c.style.display = on ? '' : 'none'; if (on){ const pt = f.p.getPointAtLength(q * f.len); f.c.setAttribute('cx', pt.x); f.c.setAttribute('cy', pt.y); f.g.setAttribute('cx', pt.x); f.g.setAttribute('cy', pt.y); } });
      requestAnimationFrame(tick);
    }
    function play(cycles){ if (!running){ running = true; start = performance.now(); until = cycles * CYCLE; requestAnimationFrame(tick); } else until = Math.max(until, performance.now() - start + cycles * CYCLE); }
    // keep the diagram running whenever it is on screen
    new IntersectionObserver(es => es.forEach(e => { hovered = e.isIntersecting; if (hovered) play(1); }), {threshold:0.2}).observe(svg);
  });
}
