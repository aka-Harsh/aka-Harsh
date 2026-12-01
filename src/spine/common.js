import { root } from '../lib/util.js';

// read a design token (CSS custom property) as a three.js colour
export const cssColor = n => new THREE.Color(getComputedStyle(root).getPropertyValue(n).trim() || '#000');
