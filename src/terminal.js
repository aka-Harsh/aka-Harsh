/* =========================================================
   Contact: a small terminal with five commands
   (links and numbers: content/profile.json)
   ========================================================= */
import profile from '../content/profile.json';
import { reduce } from './lib/util.js';
import { telHref, phoneText } from './contact.js';

export function initTerminal(){
  const L = profile.links;
  const out = document.getElementById('termOut'), body = document.getElementById('termBody'), inWrap = document.getElementById('termIn'), input = document.getElementById('termInput');
  const CMDS = {
    email:    {desc:'open an email to Harsh', label:'Opening your email app', url:'mailto:' + L.email, text:L.email},
    github:   {desc:'open Harsh’s GitHub', label:'Opening GitHub', url:L.github, text:L.github.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')},
    linkedin: {desc:'open Harsh’s LinkedIn', label:'Opening LinkedIn', url:L.linkedin, text:L.linkedin.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')},
    phone:    {desc:'show Harsh’s phone numbers', phones:profile.phones.map(p => [p.country, phoneText(p), telHref(p)])},
    cv:       {desc:'download Harsh’s CV', label:'Downloading the CV', url:L.cv, text:'download link'}
  };
  const NAMES = Object.keys(CMDS);
  const hist = []; let hi = -1, busy = false;
  const line = (parts, cls) => { const p = document.createElement('p'); if (cls) p.className = cls; (Array.isArray(parts) ? parts : [parts]).forEach(x => p.append(x)); out.appendChild(p); body.scrollTop = body.scrollHeight; return p; };
  const span = (t, c) => { const s = document.createElement('span'); s.className = c; s.textContent = t; return s; };
  const pause = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  function available(){
    line(span('Available commands:', 'mut'));
    NAMES.forEach(n => line(['  ', n.padEnd(10, ' '), span(CMDS[n].desc, 'mut')]));
  }
  function open(c){
    const a = document.createElement('a'); a.href = c.url; a.textContent = c.text;
    if (!c.url.startsWith('mailto:')){ a.target = '_blank'; a.rel = 'noopener'; }
    line(['  ', span(c.label + '... ', 'sig'), a]);
    // the printed link is the fallback if the browser blocks the new window
    if (c.url.startsWith('mailto:')) location.href = c.url;
    else window.open(c.url, '_blank', 'noopener');
  }
  function run(raw){
    const cmd = raw.trim().toLowerCase();
    if (!cmd) return;
    const pl = line([span('$ ', 'sig')]); pl.append(raw.trim());
    hist.unshift(raw.trim()); hi = -1;
    if (CMDS[cmd] && CMDS[cmd].phones){
      CMDS[cmd].phones.forEach(([where, num, href]) => { const a = document.createElement('a'); a.href = href; a.textContent = num; line(['  ', span(where.padEnd(10, ' '), 'mut'), a]); });
    }
    else if (CMDS[cmd]) open(CMDS[cmd]);
    else line(span('error: "' + raw.trim() + '" is not available. Pick one of: ' + NAMES.join(', ') + '.', 'err'));
  }
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter'){ e.preventDefault(); if (busy) return; const v = input.value; input.value = ''; run(v); }
    else if (e.key === 'ArrowUp'){ if (hist.length){ hi = Math.min(hist.length - 1, hi + 1); input.value = hist[hi]; e.preventDefault(); } }
    else if (e.key === 'ArrowDown'){ hi = Math.max(-1, hi - 1); input.value = hi < 0 ? '' : hist[hi]; e.preventDefault(); }
  });
  body.addEventListener('click', e => { if (!e.target.closest('a') && !getSelection().toString()) input.focus({preventScroll:true}); });
  async function autoplay(){
    busy = true;
    const pl = line([span('$ ', 'sig')]);
    const txt = 'connect --with-me';
    for (let i = 0; i < txt.length; i++){ pl.append(txt[i]); await pause(45); }
    await pause(250);
    line(span('Resolving harsh-mehta...', 'mut')); await pause(350);
    line(span('Connection established.', 'sig')); await pause(250);
    available();
    inWrap.hidden = false; busy = false;
  }
  let started = false;
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting && !started){ started = true; autoplay(); o.disconnect(); } }), {threshold:0.4}).observe(document.getElementById('term'));
}
