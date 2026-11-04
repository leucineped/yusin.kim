import { createKeywordField } from './keyword-field.js';

(() => {
  'use strict';
  const chapters = [...document.querySelectorAll('[data-chapter]')];
  const links = [...document.querySelectorAll('[data-chapter-link]')];
  const scenes = [...document.querySelectorAll('[data-scene]')];
  const number = document.querySelector('.stage-number');
  const progress = document.querySelector('.story-progress');
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileField = document.querySelector('[data-keyword-field]').cloneNode(true);
  document.querySelector('[data-keyword-mount]').prepend(mobileField);
  const toggles = [...document.querySelectorAll('.motion-toggle, .field-motion-toggle')];
  const fields = [...document.querySelectorAll('[data-keyword-field]')].map(root => createKeywordField(root, motionPreference));
  let activeId = '';
  let scheduled = false;

  function activate(id) {
    if (id === activeId) return;
    activeId = id;
    links.forEach(link => {
      if (link.dataset.chapterLink === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    scenes.forEach(scene => {
      const isActive = scene.dataset.scene === id;
      scene.classList.toggle('is-active', isActive);
      scene.inert = !isActive;
      scene.setAttribute('aria-hidden', String(!isActive || scene.dataset.scene !== 'medical-ai'));
    });
    number.textContent = `${String(chapters.findIndex(chapter => chapter.id === id) + 1).padStart(2, '0')} / 04`;
    fields.forEach(field => field.sync());
  }

  function update() {
    scheduled = false;
    const guide = Math.min(window.innerHeight * .45, 380);
    let active = chapters[0];
    for (const chapter of chapters) {
      if (chapter.getBoundingClientRect().top <= guide) active = chapter;
    }
    activate(active.id);
    const first = chapters[0].getBoundingClientRect();
    const last = chapters[chapters.length - 1].getBoundingClientRect();
    const distance = last.bottom - first.top - window.innerHeight + 64;
    const fraction = distance > 0 ? Math.max(0, Math.min(1, (64 - first.top) / distance)) : 0;
    progress.style.width = `${fraction * 100}%`;
  }

  function scheduleUpdate() {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(update);
    }
  }

  function setMotion(paused) {
    paused = paused || motionPreference.matches;
    document.body.classList.toggle('motion-paused', paused);
    toggles.forEach(toggle => {
      toggle.disabled = motionPreference.matches;
      toggle.setAttribute('aria-pressed', String(paused));
      toggle.setAttribute('aria-label', motionPreference.matches ? 'Ambient motion reduced by system preference' : paused ? 'Resume ambient motion' : 'Pause ambient motion');
      toggle.textContent = motionPreference.matches ? 'Motion reduced' : paused ? 'Resume motion ▷' : 'Pause motion Ⅱ';
    });
    fields.forEach(field => field.sync());
  }

  toggles.forEach(toggle => toggle.addEventListener('click', () => setMotion(!document.body.classList.contains('motion-paused'))));
  motionPreference.addEventListener('change', event => setMotion(event.matches));
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('load', scheduleUpdate);
  if (document.fonts) document.fonts.ready.then(scheduleUpdate);
  setMotion(motionPreference.matches);
  update();
})();
