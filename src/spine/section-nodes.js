/* =========================================================
   Section nodes where the cables plug in
   ========================================================= */
import { isMobile } from '../lib/util.js';

const TARGETS = ['edu-title', 'work-title', 'skills-title', 'proj-title', 'ach-title', 'contact-title'];
let nodes = [];
export const getNodes = () => nodes;

export function placeNodes(){
  const nodeLayer = document.getElementById('nodes');
  const nodeTargets = TARGETS.map(id => document.getElementById(id));
  nodeLayer.innerHTML = '';
  const m = isMobile();
  nodes = nodeTargets.map(el => {
    const r = el.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(el).fontSize) || 40;
    const x = r.left - (m ? 16 : 34), y = r.top + scrollY + Math.min(r.height, fs * 1.05) / 2;
    const n = document.createElement('div'); n.className = 'node'; n.style.left = x + 'px'; n.style.top = y + 'px';
    nodeLayer.appendChild(n);
    return {el:n, x, y};
  });
  return nodes;
}
