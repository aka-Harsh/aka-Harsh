/* =========================================================
   Contact: the "Prefer a click?" cards (content: content/profile.json)
   ========================================================= */
import profile from '../content/profile.json';

const ICONS = {
  email: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5 12 13l8.5-6.5"/></svg>',
  github: '<svg viewBox="0 0 24 24"><path d="M8 7 3 12l5 5M16 7l5 5-5 5M14 4l-4 16"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  cv: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9.5 14.5 12 17l2.5-2.5"/></svg>'
};

// phone helpers shared with the terminal
export const telHref = p => 'tel:' + p.code + (p.number || '').replace(/[^\d]/g, '');
export const phoneText = p => p.code + ' ' + (p.number || '[number]');

export function renderContact(){
  const L = profile.links, ul = document.getElementById('quickLinks');
  const ic = name => { const s = document.createElement('span'); s.className = 'ic'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = ICONS[name]; return s; };
  const span = (cls, txt) => { const s = document.createElement('span'); s.className = cls; s.textContent = txt; return s; };
  const card = (name, href, t, d, external) => {
    const li = document.createElement('li'), a = document.createElement('a'); a.href = href;
    if (external){ a.target = '_blank'; a.rel = 'noopener'; }
    a.append(ic(name), span('t', t), span('d', d)); li.appendChild(a); ul.appendChild(li);
  };
  card('email', 'mailto:' + L.email, 'Email', L.email, false);
  card('github', L.github, 'GitHub', 'Code and projects', true);
  card('linkedin', L.linkedin, 'LinkedIn', 'Experience and network', true);
  // phone: one card, a link per number
  const li = document.createElement('li'), q = document.createElement('div'); q.className = 'qcard';
  const d = span('d', '');
  profile.phones.forEach(p => {
    const a = document.createElement('a'); a.href = telHref(p);
    a.append(p.country + ' ' + p.code + ' ');
    if (p.number) a.append(p.number);
    else { const m = document.createElement('mark'); m.className = 'ph'; m.textContent = '[number]'; a.appendChild(m); }
    d.appendChild(a);
  });
  q.append(ic('phone'), span('t', 'Phone'), d); li.appendChild(q); ul.appendChild(li);
  card('cv', L.cv, 'CV', 'Download', true);
}
