'use strict';

const navigation = document.querySelector('.section-nav');
const sectionLinks = Array.from(navigation.querySelectorAll('a'));
const sections = sectionLinks.map(link => document.getElementById(link.hash.slice(1)));

const hero = document.getElementById('top');
const compactOffset = 24;
let activeSection = sections[0];
let scrollFrame;

function updateCompactNavigation() {
  const heroBottom = hero.getBoundingClientRect().bottom;
  // Give the sticky header room to resize without toggling at its own boundary.
  if (heroBottom <= -compactOffset) navigation.classList.add('is-compact');
  else if (heroBottom >= 0) navigation.classList.remove('is-compact');
}

function scheduleNavigationUpdate() {
  if (scrollFrame) return;
  scrollFrame = requestAnimationFrame(() => {
    scrollFrame = null;
    updateCompactNavigation();
  });
}
window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', scheduleNavigationUpdate);

const versionSelect = document.getElementById('mri-version');
const versionPanels = Array.from(document.querySelectorAll('.version-panel'));

function showVersion(id) {
  versionSelect.value = id;
  for (const panel of versionPanels) panel.hidden = panel.id !== id;
}

versionSelect.addEventListener('change', () => {
  showVersion(versionSelect.value);
  history.replaceState(history.state, '', '#' + versionSelect.value);
});
versionSelect.closest('.version-picker').hidden = false;
showVersion(versionSelect.value);

const builder = document.getElementById('prompt-builder');
const fields = Array.from(builder.querySelectorAll('.builder-fields textarea'));
const output = document.getElementById('assembled-prompt');
const builderCopy = builder.querySelector('[data-copy]');
const builderStatus = builder.querySelector('.copy-status');

function assemblePrompt() {
  const parts = fields
    .filter(field => field.value.trim())
    .map(field => {
      const label = field.labels[0].textContent.trim();
      return label + '\n' + field.value.trim();
    });
  output.value = parts.join('\n\n');
  builderCopy.disabled = !output.value;
  builderStatus.textContent = '';
}

builder.addEventListener('input', assemblePrompt);
window.addEventListener('pageshow', assemblePrompt);
assemblePrompt();
builder.hidden = false;

let activeGuide;
let guidePinned = false;

function closeGuide() {
  if (!activeGuide) return;
  const { button, panel } = activeGuide;
  if (panel.contains(document.activeElement)) button.focus({ preventScroll: true });
  button.setAttribute('aria-expanded', 'false');
  panel.hidden = true;
  activeGuide = undefined;
  guidePinned = false;
}

function openGuide(guide, pin = false) {
  if (activeGuide !== guide) closeGuide();
  activeGuide = guide;
  guidePinned = pin;
  guide.button.setAttribute('aria-expanded', 'true');
  guide.panel.hidden = false;
}

for (const button of builder.querySelectorAll('.field-info')) {
  const guide = { button, panel: document.getElementById(button.getAttribute('aria-controls')) };
  const heading = button.closest('.field-heading');

  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !guidePinned) openGuide(guide);
  });
  heading.addEventListener('pointerleave', () => {
    if (activeGuide === guide && !guidePinned && !guide.panel.contains(document.activeElement)) closeGuide();
  });
  heading.addEventListener('focusout', event => {
    if (activeGuide === guide && event.relatedTarget && !heading.contains(event.relatedTarget)) closeGuide();
  });
  button.addEventListener('click', () => {
    if (activeGuide === guide && guidePinned) closeGuide();
    else openGuide(guide, true);
  });
}

document.addEventListener('pointerdown', event => {
  if (activeGuide && !activeGuide.button.closest('.field-heading').contains(event.target)) closeGuide();
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && activeGuide) {
    closeGuide();
    event.preventDefault();
  }
});

function selectForManualCopy(source) {
  source.focus({ preventScroll: true });
  if (source instanceof HTMLTextAreaElement) {
    source.select();
    return;
  }
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(source);
  selection.removeAllRanges();
  selection.addRange(range);
}

const copyConfirmation = document.getElementById('copy-confirmation');
let copyTrigger;

copyConfirmation.addEventListener('click', event => {
  if (event.target === copyConfirmation) copyConfirmation.close();
});
copyConfirmation.addEventListener('close', () => {
  copyTrigger?.focus({ preventScroll: true });
});

for (const button of document.querySelectorAll('[data-copy]')) {
  button.hidden = false;
  button.addEventListener('click', async () => {
    const source = document.getElementById(button.dataset.copy);
    const status = button.closest('[data-copy-region]').querySelector('.copy-status');
    const value = source instanceof HTMLTextAreaElement ? source.value : source.textContent;
    status.textContent = '';

    try {
      await navigator.clipboard.writeText(value);
    } catch {
      selectForManualCopy(source);
      status.textContent = 'Copy the selected text with Ctrl+C, Command+C, or your device’s Copy menu. You can also select the text yourself.';
      return;
    }

    if (typeof copyConfirmation.showModal === 'function') {
      if (!copyConfirmation.open) {
        copyTrigger = button;
        copyConfirmation.showModal();
      }
    } else {
      status.textContent = 'Copied to clipboard.';
    }
  });
}

for (const viewer of document.querySelectorAll('.demo-viewer')) {
  const toolbar = viewer.querySelector('.demo-toolbar');
  const button = toolbar.querySelector('.demo-enlarge');
  const details = viewer.closest('details');

  function updatePreviewButton() {
    const enlarged = document.fullscreenElement === viewer || viewer.classList.contains('is-enlarged');
    button.textContent = enlarged ? 'Return to normal size' : 'Enlarge preview';
  }

  button.addEventListener('click', async () => {
    if (document.fullscreenElement === viewer) {
      await document.exitFullscreen();
    } else if (viewer.classList.contains('is-enlarged')) {
      viewer.classList.remove('is-enlarged');
    } else if (document.fullscreenEnabled && viewer.requestFullscreen) {
      try {
        await viewer.requestFullscreen();
      } catch {
        viewer.classList.add('is-enlarged');
      }
    } else {
      viewer.classList.add('is-enlarged');
    }
    updatePreviewButton();
  });

  document.addEventListener('fullscreenchange', updatePreviewButton);
  details.addEventListener('toggle', () => {
    if (!details.open) {
      viewer.classList.remove('is-enlarged');
      updatePreviewButton();
    }
  });
  toolbar.hidden = false;
}

const stackPlanner = document.getElementById('stack-planner');
const stackForm = document.getElementById('stack-planner-form');
const stackSummary = document.getElementById('stack-plan-summary');
const publicHost = document.getElementById('stack-public-host');
const browserStorage = document.getElementById('stack-browser-storage');
const mobileStorage = document.getElementById('stack-mobile-storage');
const stackFeatures = stackPlanner.querySelectorAll('[data-plan-feature]');
const stackPlans = stackPlanner.querySelectorAll('[data-plan]');
const stackStorage = stackPlanner.querySelectorAll('[data-plan-storage]');
const stackPlatforms = stackPlanner.querySelectorAll('[data-plan-platform]');
const platformNames = {
  web: 'Website',
  mobile: 'Installed phone app',
  internal: 'Internal team tool'
};

function updateStackPlan() {
  const choices = new FormData(stackForm);
  const storage = choices.get('storage');
  const platform = choices.get('platform');
  let plan = 'static';
  if (['server', 'rules', 'reminders', 'ai'].some(feature => choices.has(feature))) plan = 'server';
  else if (choices.has('accounts') || choices.has('uploads') || storage === 'shared') plan = 'managed';

  for (const panel of stackPlatforms) panel.hidden = panel.dataset.planPlatform !== platform;
  for (const panel of stackPlans) panel.hidden = panel.dataset.plan !== plan;
  for (const panel of stackStorage) panel.hidden = panel.dataset.planStorage !== storage;
  for (const panel of stackFeatures) panel.hidden = !choices.has(panel.dataset.planFeature);
  publicHost.hidden = platform !== 'web' || choices.has('sensitive');
  browserStorage.hidden = platform === 'mobile';
  mobileStorage.hidden = platform !== 'mobile';

  const storageName = { none: '', device: ' · On-device storage', shared: ' · Shared database' };
  const planName = { static: 'Runs on the user’s device', managed: 'Managed back end', server: 'Server logic' };
  const summary = [platformNames[platform], planName[plan]].join(' · ') + storageName[storage];
  if (stackSummary.textContent !== summary) stackSummary.textContent = summary;
}

stackForm.addEventListener('change', updateStackPlan);
stackForm.addEventListener('reset', () => requestAnimationFrame(updateStackPlan));
window.addEventListener('pageshow', updateStackPlan);
updateStackPlan();
stackPlanner.hidden = false;

function showLinkedSection(moveFocus = false) {
  const target = document.getElementById(location.hash.slice(1));
  activeSection = target?.closest('.chapter') ?? (target ? activeSection : sections[0]);

  for (const section of sections) section.hidden = section !== activeSection;
  for (const link of sectionLinks) {
    if (link.hash === '#' + activeSection.id) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

  const version = target?.closest('.version-panel');
  if (version) showVersion(version.id);
  if (target instanceof HTMLDetailsElement) target.open = true;
  if (target === activeSection) {
    if (moveFocus) {
      document.getElementById(activeSection.getAttribute('aria-labelledby')).focus({ preventScroll: true });
    }
    const heroEnd = Math.ceil(hero.getBoundingClientRect().bottom + window.scrollY);
    window.scrollTo(0, heroEnd + compactOffset);
  } else if (target) {
    target.scrollIntoView();
  } else if (!location.hash) {
    window.scrollTo(0, 0);
  }
  updateCompactNavigation();
}

window.addEventListener('hashchange', () => showLinkedSection(true));
showLinkedSection();
