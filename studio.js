const projectInfo = {
  'maison-aura': { name: 'Maison Aura', category: 'Beauty studio demo', image: 'salon', description: 'A scroll-driven salon walkthrough with a gallery, reviews and appointment booking. An AI stylist concept lets visitors upload a photo to explore a look.' },
  kinetic: { name: 'Kinetic', category: 'Fitness studio demo', image: 'fitness', description: 'A fitness dashboard with attendance streaks, a diet and macro planner, and a workout progress camera. Members can follow form guides and use a rest timer, while the studio has a separate owner area.', url: 'https://asterstudio-kartik.github.io/Kinetic-Fitness-Studio-Demo/' },
  brightline: { name: 'Brightline Dental', category: 'Dental clinic demo', image: 'dental', description: 'A clinic website where visitors can compare before-and-after results, review services and prices, read common questions and request an appointment.', url: 'https://asterstudio-kartik.github.io/Brightline-Dental-Demo/' }
};
const byId = id => document.getElementById(id);
const dialog = byId('project-dialog');
document.querySelectorAll('[data-project]').forEach(trigger => {
  trigger.addEventListener('click', () => {
    const project = projectInfo[trigger.dataset.project];
    byId('dialog-title').textContent = project.name;
    byId('dialog-category').textContent = project.category;
    byId('dialog-description').textContent = project.description;
    byId('dialog-shot').src = 'assets/' + project.image + '.webp';
    byId('dialog-shot').alt = project.name + ' website preview';
    const link = byId('demo');
    link.hidden = !project.url;
    if (project.url) link.href = project.url;
    else link.removeAttribute('href');
    dialog.showModal();
  });
});
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
const business = byId('business');
const mood = byId('mood');
const brief = byId('brief');
function updateStyle() {
  byId('mock-name').textContent = business.value.trim() || 'Your business';
  byId('mock').dataset.mood = mood.value;
}
business.addEventListener('input', updateStyle);
mood.addEventListener('change', updateStyle);
byId('request-style').addEventListener('click', () => {
  const line = 'I’d like a website for ' + (business.value.trim() || 'my business') + ' in the ' + mood.value + ' style.';
  if (!brief.value.includes(line)) brief.value = [brief.value.trim(), line].filter(Boolean).join('\n\n');
});
const form = byId('enquiry');
const sender = byId('sender');
const email = 'kartik.asterstudio@gmail.com';
function message() {
  return 'Hi Kartik,\n\n' + brief.value.trim() + '\n\n' + sender.value.trim();
}
form.addEventListener('submit', event => {
  event.preventDefault();
  location.href = 'mailto:' + email + '?subject=' + encodeURIComponent('Project enquiry from ' + sender.value.trim()) + '&body=' + encodeURIComponent(message());
  byId('status').textContent = 'Send the draft from your email app. You can also copy your message.';
});
byId('copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  try {
    await navigator.clipboard.writeText(message());
    byId('status').textContent = 'Message copied. Email it to ' + email + '.';
  } catch {
    brief.focus();
    brief.select();
    byId('status').textContent = 'Your project details are selected. Copy them and email ' + email + '.';
  }
});

function enableCursorRing() {
  const ring = document.createElement('span');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');
  ring.hidden = true;
  document.body.append(ring);

  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  function hideRing() {
    ring.hidden = true;
  }
  function trackMouse(event) {
    if (event.pointerType !== 'mouse') {
      hideRing();
      return;
    }
    ring.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
    ring.hidden = false;
  }

  document.addEventListener('pointermove', trackMouse, options);
  document.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') hideRing();
  }, options);
  document.documentElement.addEventListener('pointerleave', hideRing, options);
  document.addEventListener('keydown', hideRing, options);
  window.addEventListener('blur', hideRing, options);
  document.addEventListener('visibilitychange', hideRing, options);
  return () => {
    controller.abort();
    ring.remove();
  };
}

const cursorPreference = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
let removeCursorRing;
function syncCursorPreference() {
  removeCursorRing?.();
  removeCursorRing = cursorPreference.matches ? enableCursorRing() : undefined;
}
cursorPreference.addEventListener('change', syncCursorPreference);
syncCursorPreference();
