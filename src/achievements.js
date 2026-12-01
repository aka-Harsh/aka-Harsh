/* =========================================================
   Achievements: an experiment-tracking dashboard
   (content: content/achievements.json, images in public/images/achievements/)
   ========================================================= */
import data from '../content/achievements.json';
import { reduce, phHtml, escapeHtml, asset } from './lib/util.js';

export function initAchievements(){
  let paperNo = 0;
  const RUNS = data.runs.map(r => {
    const n = r.kind === 'paper' ? ++paperNo : 0;
    return Object.assign({}, r, {
      title: r.title || phHtml('[Paper ' + n + ' title]'),
      kv: r.details.map(([k, v]) => [k, v || phHtml(data.placeholders[k] || '[' + k + ']')]),
      imgs: (r.images || []).map((im, i) => {
        const o = typeof im === 'string' ? {src: im} : im;
        return {src: asset(o.src), thumb: asset(o.thumb || o.src), caption: o.caption || ((r.kind === 'hack' ? 'Photo from ' : 'Certificate for ') + r.id)};
      })
    });
  });
  const list = document.getElementById('runsList'), sum = document.getElementById('runSum'), dashEl = document.getElementById('dash');

  /* ---------- full-screen viewer: one image, or a small gallery with arrows ---------- */
  const lb = document.getElementById('lb'), lbImg = document.getElementById('lbImg'), lbCap = document.getElementById('lbCap'), lbX = document.getElementById('lbX');
  const lbPrev = document.getElementById('lbPrev'), lbNext = document.getElementById('lbNext'), lbCount = document.getElementById('lbCount');
  let lbReturn = null, lbList = [], lbIdx = 0, swapT = 0;
  function lbShow(i, animate){
    lbIdx = (i + lbList.length) % lbList.length;
    const it = lbList[lbIdx];
    const apply = () => {
      lbImg.src = it.src; lbImg.alt = it.caption; lbCap.textContent = it.caption;
      lbCount.textContent = lbList.length > 1 ? (lbIdx + 1) + ' / ' + lbList.length : '';
      if (lbImg.complete) lbImg.classList.remove('swap');
      // warm the cache for the neighbours
      if (lbList.length > 1) [1, -1].forEach(d => { const im = new Image(); im.src = lbList[(lbIdx + d + lbList.length) % lbList.length].src; });
    };
    clearTimeout(swapT);
    if (animate && !reduce){ lbImg.classList.add('swap'); swapT = setTimeout(apply, 160); } else apply();
  }
  lbImg.addEventListener('load', () => lbImg.classList.remove('swap'));
  function openLb(imgs, from){
    lbReturn = from; lbList = imgs;
    const multi = imgs.length > 1;
    lbPrev.hidden = lbNext.hidden = !multi; lb.classList.toggle('gallery', multi);
    lb.setAttribute('aria-label', multi ? 'Gallery' : 'Photo');
    lbShow(0, false);
    lb.hidden = false; requestAnimationFrame(() => lb.classList.add('open')); lbX.focus();
  }
  function closeLb(){ lb.classList.remove('open'); setTimeout(() => { lb.hidden = true; }, reduce ? 0 : 260); if (lbReturn) lbReturn.focus(); }
  lbX.addEventListener('click', closeLb);
  lbPrev.addEventListener('click', () => lbShow(lbIdx - 1, true));
  lbNext.addEventListener('click', () => lbShow(lbIdx + 1, true));
  lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight' && lbList.length > 1) lbShow(lbIdx + 1, true);
    else if (e.key === 'ArrowLeft' && lbList.length > 1) lbShow(lbIdx - 1, true);
    else if (e.key === 'Tab'){
      // keep focus inside the viewer
      e.preventDefault();
      const f = [lbX, lbPrev, lbNext].filter(b => !b.hidden);
      const k = f.indexOf(document.activeElement);
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  // swipe between images on touch screens
  let sx = null;
  lb.addEventListener('pointerdown', e => { sx = e.clientX; });
  lb.addEventListener('pointerup', e => { if (sx === null || lbList.length < 2) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) lbShow(lbIdx + (dx < 0 ? 1 : -1), true); });

  // filter counts
  const count = k => RUNS.filter(r => k === 'all' || r.kind === k).length;
  document.querySelectorAll('.df').forEach(f => { f.querySelector('i').textContent = count(f.dataset.f); });

  let cur = -1;
  const rows = RUNS.map((r, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button'); b.type = 'button'; b.className = 'run-row'; b.dataset.kind = r.kind;
    b.innerHTML = '<span class="rn"><span class="dot" style="background:' + (r.state === 'training' || r.state === 'validating' ? '#FFB341' : r.state === 'deployed' ? '#FF7A14' : '#EDE6E1') + '"></span><code>' + r.id + '</code>' + (r.best ? '<span class="star" aria-label="best run">★</span>' : '') + '</span>' +
      '<span class="st ' + r.state + '">' + r.label + '</span>' +
      '<span class="res">' + r.result + '</span>' +
      '<span class="bar' + (r.live ? ' live' : '') + '" role="img" aria-label="' + r.progress + '% complete"><span></span></span>';
    b.addEventListener('click', () => show(i));
    li.appendChild(b); list.appendChild(li);
    return b;
  });
  function show(i){
    if (i === cur) return; cur = i;
    rows.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
    const r = RUNS[i];
    sum.classList.add('swap');
    setTimeout(() => {
      let h = '<p class="rs-id">run: ' + r.id + '</p>';
      if (r.metric) h += '<h3 class="rs-title"><span>' + r.title + '</span><span class="rs-place"><b>' + r.metric[0] + '</b> ' + r.metric[1] + '</span></h3>';
      else h += '<h3>' + r.title + '</h3>';
      if (r.kind === 'paper'){
        const names = ['Submitted', 'Preprint', 'Published'];
        h += '<div class="rs-stages" aria-label="Stage: ' + r.label + '">' + names.map((n, k) => (k ? '<i class="' + (k <= r.stage ? 'on' : '') + '"></i>' : '') + '<span class="' + (k <= r.stage ? 'on' : '') + '">' + n + '</span>').join('') + '</div>';
      }
      h += '<dl class="rs-kv">' + r.kv.map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl>';
      // papers open their certificate from a "Show certificate" link; hackathons keep the envelope
      const certLink = r.kind === 'paper' && r.imgs.length > 0;
      // link.href: a URL links out, "" is a dashed placeholder, null shows the label as plain text (e.g. "Coming soon")
      const parts = [];
      if (r.link){
        if (r.link.href === null) parts.push('<span class="soon">' + r.link.label + '</span>');
        else if (r.link.href) parts.push('<a href="' + escapeHtml(/^https?:/.test(r.link.href) ? r.link.href : asset(r.link.href)) + '" target="_blank" rel="noopener">' + r.link.label + '</a>');
        else parts.push('<a class="todo" href="#" aria-disabled="true">' + r.link.label + '</a>');
      }
      if (certLink) parts.push('<button class="rs-cert" type="button" aria-haspopup="dialog">Show certificate</button>');
      if (parts.length) h += '<p class="rs-links">' + parts.join('') + '</p>';
      // the envelope only appears when a hackathon run has photos
      if (r.imgs.length && !certLink){
        const many = r.imgs.length > 1;
        const what = r.kind === 'hack' ? (many ? 'photos from ' : 'the photo from ') + r.id : 'the certificate for ' + r.id;
        const note = r.note || (r.kind === 'hack' ? (many ? 'Photos from the event' : 'Photo from the event') : 'Certificate');
        h += '<div class="env-wrap"><button class="env" type="button" aria-label="Open ' + what + '"><span class="env-back"></span><span class="env-photo"><img src="' + escapeHtml(r.imgs[0].thumb) + '" alt=""></span><span class="env-front"></span><span class="env-lab">click me</span><span class="env-flap"><span class="env-seal" aria-hidden="true">★</span></span></button>';
        h += '<p class="env-note">' + escapeHtml(note) + '</p></div>';
      }
      sum.innerHTML = h;
      const env = sum.querySelector('.env');
      if (env) env.addEventListener('click', e => openLb(r.imgs, e.currentTarget));
      const cert = sum.querySelector('.rs-cert');
      if (cert) cert.addEventListener('click', e => openLb(r.imgs, e.currentTarget));
      sum.classList.remove('swap');
    }, reduce ? 0 : 160);
  }
  document.querySelectorAll('.df').forEach(f => f.addEventListener('click', () => {
    document.querySelectorAll('.df').forEach(x => x.setAttribute('aria-pressed', x === f ? 'true' : 'false'));
    const k = f.dataset.f;
    rows.forEach(b => b.classList.toggle('hidden', k !== 'all' && b.dataset.kind !== k));
    const first = rows.findIndex(b => !b.classList.contains('hidden'));
    if (rows[cur].classList.contains('hidden')) show(first);
  }));
  rows.forEach((b, i) => { b.parentNode.style.transitionDelay = (i * 70) + 'ms'; b.addEventListener('keydown', e => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault(); const vis = rows.filter(x => !x.classList.contains('hidden')); const j = vis.indexOf(b) + (e.key === 'ArrowDown' ? 1 : -1); const t = vis[(j + vis.length) % vis.length]; t.focus(); show(rows.indexOf(t)); }); });
  // progress bars fill when the dashboard comes into view
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting){ dashEl.classList.add('in'); rows.forEach((b, i) => { const s = b.querySelector('.bar span'); setTimeout(() => { s.style.width = RUNS[i].progress + '%'; }, reduce ? 0 : 120 * i); }); o.disconnect(); } }), {threshold:0.3}).observe(dashEl);
  show(0);
}
