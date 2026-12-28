import { createPractice } from './practice.js';
import { createLibrary } from './library.js';
import { createCommunity } from './community.js';
import { careerTracks } from './careers.js';
import { createGigs, sourceGigs } from './gigs.js';

const landing = document.getElementById('landing');
const studio = document.getElementById('studio-app');
const panel = document.getElementById('studio-panel');
const main = document.getElementById('studio-main');
const toastElement = document.getElementById('toast');
const studioLinks = [...document.querySelectorAll('.studio-nav a')];
const accountLink = document.querySelector('[data-account-link]');
const viewTitles = new Map([
  ['practice', 'Practice planner'],
  ['library', 'Exercise library'],
  ['gigs', 'Gigs and careers'],
  ['community', 'Community'],
  ['account', 'Account'],
]);

let cleanup;
let activeView;
let nextDrill;
let toastTimeout;

function renderLandingLists() {
  landing.querySelector('[data-landing-tracks]').innerHTML = careerTracks.map(track => `
    <a class="career-item" href="#/gigs/tracks/${track.id}">
      <div class="career-item-heading"><strong>${track.title}</strong><span>${track.duration}</span></div>
      <p>${track.description}</p>
    </a>`).join('');
  landing.querySelector('[data-landing-gigs]').innerHTML = sourceGigs.map(gig => `
    <li>
      <div>
        <strong class="landing-gig-name">${gig.venue} · ${gig.city}</strong>
        <span class="landing-gig-detail">${gig.type} · ${gig.schedule}</span>
      </div>
      <span class="landing-gig-rate">${gig.rate}</span>
    </li>`).join('');
}

function toast(message) {
  clearTimeout(toastTimeout);
  toastElement.textContent = message;
  toastElement.hidden = false;
  toastTimeout = setTimeout(() => { toastElement.hidden = true; }, 4000);
}

function openDrill(drill) {
  nextDrill = drill;
  location.hash = '/practice';
}

function renderRoute({ focus = false } = {}) {
  const [path, search = ''] = location.hash.slice(1).split('?');
  const [area, section, item] = path.startsWith('/') ? path.slice(1).split('/') : [];
  const view = viewTitles.has(area) ? area : null;
  const params = new URLSearchParams(search);

  if (!view) {
    if (activeView) {
      cleanup?.();
      cleanup = undefined;
      activeView = undefined;
      panel.replaceChildren();
      studio.hidden = true;
      landing.hidden = false;
      document.title = 'MakuMusica | Practice Studio';
      document.querySelector('.skip-link').href = '#main';
    }
    if (path === 'top') window.scrollTo({ top: 0, behavior: 'instant' });
    else if (path) requestAnimationFrame(() => document.getElementById(path)?.scrollIntoView());
    return;
  }

  cleanup?.();
  cleanup = undefined;
  activeView = view;
  landing.hidden = true;
  studio.hidden = false;
  studioLinks.forEach(link => {
    if (link.dataset.view === view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (view === 'account') accountLink.setAttribute('aria-current', 'page');
  else accountLink.removeAttribute('aria-current');
  document.querySelector('.skip-link').href = '#studio-main';
  document.title = `${viewTitles.get(view)} | MakuMusica`;
  panel.replaceChildren();

  if (view === 'practice') {
    const practice = createPractice({ root: panel, toast, drill: nextDrill });
    nextDrill = undefined;
    cleanup = practice?.destroy;
    if (params.get('plan') === '1') practice?.openPlanner?.();
  } else if (view === 'library') {
    cleanup = createLibrary({ root: panel, toast, onPractice: openDrill, drillId: section === 'drills' ? item : undefined });
  } else if (view === 'gigs') {
    cleanup = createGigs({ root: panel, toast, trackId: section === 'tracks' ? item : undefined });
  } else if (view === 'account') {
    panel.innerHTML = '<section class="feature-card"><h1>Hosted account</h1><p>Sign in on the original MakuMusica studio for your account. This GitHub Pages copy stores practice locally and does not sync account data.</p><p><a href="https://makumusica-practice-studio.tamepapaya1.chatgpt.site/#/account">Open hosted account</a></p></section>';
  } else if (section === 'forum' && item !== 'drafts') {
    panel.innerHTML = '<section class="feature-card"><h1>Shared forum</h1><p>The shared community forum requires the hosted studio. Drafts can be kept on this device.</p><p><a href="https://makumusica-practice-studio.tamepapaya1.chatgpt.site/#/community/forum">Open hosted forum</a> · <a href="#/community/forum/drafts">Local drafts</a></p></section>';
  } else {
    cleanup = createCommunity({ root: panel, toast, section });
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
  const recording = view === 'practice' && params.get('tool') === 'recording'
    ? panel.querySelector('.recording-button')
    : null;
  if (!panel.querySelector('dialog[open]')) {
    if (recording && !recording.disabled) recording.focus();
    else if (focus) main.focus({ preventScroll: true });
  }
}

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  (activeView ? main : document.getElementById('main')).focus();
});
window.addEventListener('hashchange', () => renderRoute({ focus: true }));
document.addEventListener('skin:saved', event => toast(event.detail));
renderLandingLists();
renderRoute();
