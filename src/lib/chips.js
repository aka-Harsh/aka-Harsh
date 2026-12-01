/* ---------- Skill chips: a monogram badge plus the skill name ---------- */
import skills from '../../content/skills.json';

export const MONO = skills.monograms;
export const chipEl = name => { const c = document.createElement('span'); c.className = 'chip-s'; const m = document.createElement('span'); m.className = 'mono'; m.setAttribute('aria-hidden', 'true'); m.textContent = MONO[name] || name.slice(0, 2); c.append(m, name); return c; };
