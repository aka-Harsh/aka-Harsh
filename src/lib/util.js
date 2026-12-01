/* =========================================================
   Shared helpers used by every section module
   ========================================================= */
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const root = document.documentElement;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ss = t => t * t * (3 - 2 * t);
export const SVG_NS = 'http://www.w3.org/2000/svg';
export const svgEl = (tag, attrs, parent, txt) => { const e = document.createElementNS(SVG_NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };
export const onResize = fn => { let t = 0; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fn, 120); }); };
export const afterFonts = fn => { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn); };
export const isMobile = () => innerWidth < 880;

// Small DOM builder: el('p', 'cls', parent, 'text')
export const el = (tag, cls, parent, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; if (parent) parent.appendChild(e); return e; };

// Placeholders: an empty field in content/*.json renders as dashed, underlined text
export const phEl = text => { const m = document.createElement('mark'); m.className = 'ph'; m.textContent = text; return m; };
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
export const phHtml = text => '<mark class="ph">' + escapeHtml(text) + '</mark>';

// Paths in content/*.json are relative to the site root (public/); resolve them against the page
export const asset = p => p ? new URL(p, document.baseURI).href : p;
