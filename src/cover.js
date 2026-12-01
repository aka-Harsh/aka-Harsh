/* =========================================================
   Cover page, then the intro: boot line + token-streamed name
   ========================================================= */
import { reduce, root } from './lib/util.js';

let coverDone = false;
// the spine waits for the cover to close before the brain assembles
export const isCoverDone = () => coverDone;

export function initCover(){
  const boot = document.getElementById('boot');
  const nameEl = document.getElementById('name');
  const reveals = document.querySelectorAll('.about-top .reveal');
  const TOKENS = ['Har','sh',' Me','hta'];
  let introDone = false, introStart = performance.now();
  const timers = [];
  nameEl.textContent = '';
  const tokEls = TOKENS.map(t => { const s = document.createElement('span'); s.className = 'tok'; s.textContent = t; s.setAttribute('aria-hidden','true'); nameEl.appendChild(s); return s; });
  const caret = document.createElement('span'); caret.className = 'caret'; caret.setAttribute('aria-hidden','true');
  function finishIntro(){
    if (introDone) return;
    introDone = true; timers.forEach(clearTimeout);
    tokEls.forEach(s => s.classList.add('on')); reveals.forEach(r => r.classList.add('on'));
    caret.remove(); boot.textContent = 'ready'; boot.classList.add('gone');
    root.classList.remove('intro'); introStart = performance.now() - 10000;
  }
  /* ---------- cover: shown once per visit, then the page starts ---------- */
  const coverEl = document.getElementById('cover');
  coverDone = !coverEl;
  function startIntro(){
    introStart = performance.now();
    if (reduce){ finishIntro(); return; }
    let pct = 0;
    const tickBoot = () => { if (introDone) return; pct = Math.min(100, pct + 7 + Math.round(Math.random()*9)); boot.textContent = 'loading weights  ' + String(pct).padStart(3,' ') + '%'; if (pct < 100) timers.push(setTimeout(tickBoot, 45)); else timers.push(setTimeout(() => { boot.textContent = 'ready'; }, 120)); };
    tickBoot();
    TOKENS.forEach((_, i) => timers.push(setTimeout(() => { tokEls[i].classList.add('on'); tokEls[i].after(caret); }, 450 + i*140)));
    timers.push(setTimeout(() => reveals.forEach(r => r.classList.add('on')), 450 + TOKENS.length*140 + 200));
    timers.push(setTimeout(() => { caret.remove(); boot.classList.add('gone'); }, 2400));
    timers.push(setTimeout(() => { introDone = true; root.classList.remove('intro'); }, 2500));
    ['wheel','touchstart','keydown','pointerdown'].forEach(ev => addEventListener(ev, finishIntro, {once:true, passive:true}));
  }
  function endCover(){
    if (coverDone) return;
    coverDone = true;
    try { sessionStorage.setItem('hm-cover', '1'); } catch (e) {}
    coverEl.classList.add('gone');
    root.classList.remove('covered');
    setTimeout(() => coverEl.remove(), 1000);
    startIntro();
  }
  let seenCover = false;
  try { seenCover = sessionStorage.getItem('hm-cover') === '1'; } catch (e) {}
  if (coverEl && seenCover){ coverEl.remove(); coverDone = true; }
  if (coverDone) startIntro();
  else {
    root.classList.add('covered');
    document.getElementById('coverSkip').addEventListener('click', endCover);
    coverEl.addEventListener('keydown', e => { if (e.key === 'Escape') endCover(); if (e.key === 'Tab'){ e.preventDefault(); document.getElementById('coverSkip').focus(); } });
    setTimeout(() => document.getElementById('coverSkip').focus({preventScroll:true}), 50);
  }
}
