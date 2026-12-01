/* =========================================================
   Education: accordion (content: content/education.json)
   The globe it steers lives in globe.js
   ========================================================= */
import education from '../content/education.json';
import { el } from './lib/util.js';
import { initGlobe } from './globe.js';

export function renderEducation(){
  const acc = document.getElementById('acc');
  education.forEach((d, i) => {
    const open = i === 0;
    const item = el('div', 'acc-item' + (open ? ' open' : ''), acc); item.dataset.loc = d.location;
    const head = el('button', 'acc-head', item); head.type = 'button';
    head.setAttribute('aria-expanded', open ? 'true' : 'false'); head.setAttribute('aria-controls', 'acc-' + d.id); head.id = 'acc-' + d.id + '-h';
    el('span', 'when', head, d.when); el('span', 't', head, d.title); el('span', 'org', head, d.org);
    const chev = el('span', 'chev', head); chev.setAttribute('aria-hidden', 'true');
    const body = el('div', 'acc-body', item); body.id = 'acc-' + d.id; body.setAttribute('role', 'region'); body.setAttribute('aria-labelledby', 'acc-' + d.id + '-h');
    const dl = el('dl', '', el('div', 'acc-inner', body));
    el('dt', '', dl, 'Result'); el('dd', '', dl, d.result);
    el('dt', '', dl, 'Coursework'); const ul = el('ul', '', el('dd', '', dl)); d.coursework.forEach(c => el('li', '', ul, c));
    el('dt', '', dl, 'Highlights'); el('dd', '', dl, d.highlights);
  });
}

export function initEducation(){
  let globeFocus = null; // set by the globe once it is ready
  const accItems = Array.from(document.querySelectorAll('.acc-item'));
  accItems.forEach(item => {
    const head = item.querySelector('.acc-head');
    head.addEventListener('click', () => {
      const open = !item.classList.contains('open');
      accItems.forEach(o => { o.classList.remove('open'); o.querySelector('.acc-head').setAttribute('aria-expanded', 'false'); });
      if (open){ item.classList.add('open'); head.setAttribute('aria-expanded', 'true'); }
      if (globeFocus) globeFocus(open ? item.dataset.loc : null);
    });
  });
  globeFocus = initGlobe();
}
