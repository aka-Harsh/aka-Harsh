/* =========================================================
   Entry point. Content from content/*.json is rendered first,
   then each section starts in the same order as the original
   single-file prototype (layout-measuring code runs last).
   three.js r128 + GLTFLoader are loaded as classic scripts
   from public/vendor before this module runs (window.THREE).
   ========================================================= */
import { renderAbout, initMetrics } from './about.js';
import { renderEducation, initEducation } from './education.js';
import { renderProjects, initProjects } from './projects.js';
import { renderContact } from './contact.js';
import { initCover } from './cover.js';
import { initRain } from './rain.js';
import { initWork } from './work-embedding.js';
import { initSkills, initPipe } from './skills-network.js';
import { initAchievements } from './achievements.js';
import { initTerminal } from './terminal.js';
import { initHand } from './hand.js';
import { initChatbot } from './chatbot.js';
import { initNav } from './nav.js';
import { initSpine } from './spine/spine.js';

// 1. content
renderAbout();
renderEducation();
renderProjects();
renderContact();

// 2. behaviour
initCover();
initMetrics();
initRain();
initEducation();
initWork();
initSkills();
initPipe();
initProjects();
initAchievements();
initTerminal();
initHand();
initChatbot();
initNav();
initSpine();

// every external link opens in a new tab (also covers links created later, e.g. by the chatbot)
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="http"]');
  if (a && !a.target){ a.target = '_blank'; a.rel = 'noopener'; }
}, true);
