/* =========================================================
   Chatbot: a guided conversation with selectable options
   (content: content/chatbot.json; contact links from content/profile.json)
   ========================================================= */
import bot from '../content/chatbot.json';
import profile from '../content/profile.json';
import { reduce } from './lib/util.js';

export function initChatbot(){
  const launch = document.getElementById('botLaunch'), botEl = document.getElementById('bot'), closeB = document.getElementById('botClose');
  const log = document.getElementById('botLog'), opts = document.getElementById('botOpts');
  const P = profile.links;
  const L = Object.assign({}, bot.links, {
    email:[P.email, 'mailto:' + P.email], gh:['GitHub', P.github], li:['LinkedIn', P.linkedin], cv:['Download CV', P.cv]
  });
  const TOPICS = bot.topics;
  // "next": "topics" means the full topic list
  const N = {};
  for (const k in bot.answers){ const a = bot.answers[k]; N[k] = Object.assign({}, a, {next: a.next === 'topics' ? TOPICS : a.next}); }
  const OPT_LABEL = bot.labels;
  const JUMP = bot.jumps;
  let started = false, busy = false;
  const scrollDown = () => { log.scrollTop = log.scrollHeight; };
  function msg(cls, parts, links){
    const m = document.createElement('div'); m.className = 'msg ' + cls;
    parts.forEach(p => { if (typeof p === 'string') m.append(p); else { const k = document.createElement('mark'); k.className = 'ph'; k.textContent = p.ph; m.append(k); } });
    if (links && links.length){
      const lk = document.createElement('div'); lk.className = 'lk';
      links.forEach(key => { const a = document.createElement('a'); a.href = L[key][1]; a.textContent = L[key][0]; if (!a.href.startsWith('mailto:')){ a.target = '_blank'; a.rel = 'noopener'; } lk.appendChild(a); });
      m.appendChild(lk);
    }
    log.appendChild(m); scrollDown();
  }
  const pause = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  async function say(id){
    busy = true; opts.textContent = '';
    const node = N[id];
    for (let i = 0; i < node.say.length; i++){
      const ty = document.createElement('div'); ty.className = 'typing'; ty.innerHTML = '<i></i><i></i><i></i>'; ty.setAttribute('aria-hidden', 'true');
      log.appendChild(ty); scrollDown();
      await pause(450 + Math.min(700, (typeof node.say[i] === 'string' ? node.say[i].length : 20) * 6));
      ty.remove();
      const parts = (typeof node.say[i] === 'string' || node.say[i].ph) ? [node.say[i]] : node.say[i];
      msg('b', id === 'now' ? node.say : parts, i === node.say.length - 1 ? node.links : null);
      if (id === 'now') break;
    }
    node.next.forEach(k => {
      const b = document.createElement('button'); b.type = 'button';
      if (k[0] === '#'){ b.className = 'opt jump'; b.textContent = JUMP[k]; b.addEventListener('click', () => { document.querySelector(k).scrollIntoView({behavior: reduce ? 'auto' : 'smooth'}); if (innerWidth < 520) toggle(false); }); }
      else { b.className = 'opt'; b.textContent = OPT_LABEL[k]; b.addEventListener('click', () => { if (busy) return; msg('u', [b.textContent]); say(k); }); }
      opts.appendChild(b);
    });
    busy = false;
    const first = opts.querySelector('button'); if (first && botEl.contains(document.activeElement)) first.focus({preventScroll:true});
  }
  function toggle(open){
    botEl.hidden = !open; launch.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open){ if (!started){ started = true; say('start'); } setTimeout(() => (opts.querySelector('button') || closeB).focus({preventScroll:true}), 50); }
    else launch.focus({preventScroll:true});
  }
  launch.addEventListener('click', () => toggle(true));
  closeB.addEventListener('click', () => toggle(false));
  botEl.addEventListener('keydown', e => { if (e.key === 'Escape') toggle(false); });
}
