/* =========================================================
   Nav: active section
   ========================================================= */
import { reduce, isMobile } from './lib/util.js';

export function initNav(){
  const navLinks = Array.from(document.querySelectorAll('#nav a'));
  const sections = navLinks.map(a => document.getElementById(a.getAttribute('href').slice(1)));
  let activeIdx = -1;
  function updateActive(){
    let idx = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= innerHeight * 0.4) idx = i; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) idx = sections.length - 1;
    if (idx === activeIdx) return;
    activeIdx = idx;
    navLinks.forEach((a, i) => { a.classList.toggle('on', i === idx); if (i === idx) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (isMobile()){ const nav = document.getElementById('nav'), a = navLinks[idx]; nav.scrollTo({left: a.offsetLeft - nav.clientWidth/2 + a.clientWidth/2, behavior: reduce ? 'auto' : 'smooth'}); }
  }
  updateActive();
  let sq = false;
  addEventListener('scroll', () => { if (sq) return; sq = true; requestAnimationFrame(() => { sq = false; updateActive(); }); }, {passive:true});
}
