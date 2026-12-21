'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const listen = (element, name, fn) => element.addEventListener(name, fn);
const pressed = (element, value) => element.setAttribute('aria-pressed', String(value));
const ships = [
  {
    name: 'Judgement', status: 'Precision  /  In playtest',
    text: 'A railgun runs the length of the hull. Line up a relay behind an escort and one round can take them both. Cut thrust and let the ship drift while you turn the bow for the next shot.',
    sound: 'rail', cue: 'Hear the spinal gun'
  },
  {
    name: 'Nemesis', status: 'Swarm  /  In development',
    text: 'A deep launch channel cuts through the bow. Nemesis trades armor for fighter wings and point defense. Send the fighters out ahead and keep the carrier clear of the crossfire.',
    sound: 'wing_launch', cue: 'Hear a fighter launch'
  },
  {
    name: 'Leviathan', status: 'Bruiser  /  In development',
    text: 'Heavy armor buys Leviathan time to turn. Bring the ship alongside a patrol and let the entire broadside fire at once.',
    sound: 'broadside', cue: 'Hear the broadside'
  }
];
const angles = ['front', 'top', 'rear'];
const perspectives = ['seen from the bow', 'seen from above', 'seen from the stern'];
const clips = {
  vesper: ['The Vesper Run', 'In this early playtest, Judgement breaks through the fields, docks at Vesper Station and refits after delivery.'],
  blockade: ['Meet the blockade fleet', 'Nine hostile classes guard the route, from the fast Shrike to the Warden and its moving field.'],
  deck: ['Aboard Judgement', 'On the command deck, set targeting priorities, route power and assign a flight wing before taking the helm. Silent Android playtest footage.']
};

const bar = $('.topbar');
const menu = $('.menu');
const links = $$('nav a');
const sections = links.map(link => $(link.hash));
function showMenu(open) {
  bar.classList.toggle('expanded', open);
  menu.setAttribute('aria-expanded', String(open));
}
listen(menu, 'click', () => showMenu(!bar.classList.contains('expanded')));
listen(document, 'click', e => {
  if (!e.target.closest('.menu')) showMenu(false);
});
listen(document, 'keydown', event => {
  if (event.key === 'Escape' && bar.classList.contains('expanded')) {
    showMenu(false);
    menu.focus();
  }
});
listen(bar, 'focusout', event => {
  if (!bar.contains(event.relatedTarget)) showMenu(false);
});
function updateNav() {
  bar.classList.toggle('compact', scrollY > 15);
  const atEnd = scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3;
  const current = atEnd ? sections.length - 1 : sections.reduce((n, section, i) =>
    section.getBoundingClientRect().top < bar.offsetHeight + 60 ? i : n, 0);
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
listen(window, 'scroll', updateNav);
listen(window, 'resize', () => { showMenu(false); updateNav(); });
updateNav();

const player = $('#player');
const video = $('video');
const ambience = $('#ambience');
const sound = $('.sound');
const sample = $('#weapon');
const effect = $('#effect');
let ambientEnabled = false;
let toastTimer;
function report(message) {
  $('#status').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#status').textContent = ''; }, 4200);
}

function setSound(on) {
  ambientEnabled = on;
  pressed(sound, on);
  $('#sound-state').textContent = on ? 'on' : 'off';
  if (!on || player.open || document.hidden) ambience.pause();
  else ambience.play().catch(error => {
    if (error.name === 'AbortError') return;
    setSound(false);
    report('Bridge audio unavailable. Please try again.');
  });
}
listen(sound, 'click', () => setSound(!ambientEnabled));
function stopEffect() {
  effect.pause();
  pressed(sample, false);
}
listen(effect, 'ended', stopEffect);
listen(document, 'visibilitychange', () => {
  if (document.hidden) {
    stopEffect();
    video.pause();
  }
  setSound(ambientEnabled);
});

let shipIndex = 0;
let angleIndex = 0;
const art = $$('.orbit');
const shipControls = $$('.ships button');
const viewControls = $$('.angles button');
const hull = $('#hull');
function showShip(index, angle = angleIndex) {
  stopEffect();
  shipIndex = (index + ships.length) % ships.length;
  angleIndex = angle;
  const ship = ships[shipIndex];
  art.forEach((image, i) => image.classList.toggle('active', i === shipIndex));
  $('.counter b').textContent = '0' + (shipIndex + 1);
  $('#featured').textContent = ship.name;
  shipControls.forEach((button, i) => pressed(button, i === shipIndex));
  viewControls.forEach((button, i) => pressed(button, i === angleIndex));
  hull.src = ship.name.toLowerCase() + '-' + angles[angle] + '.webp';
  hull.alt = ship.name + ' ' + perspectives[angle];
  $('#ship-name').textContent = ship.name;
  $('#role').textContent = ship.status;
  $('#description').textContent = ship.text;
  $('#weapon span').textContent = ship.cue;
}
listen($('.prev'), 'click', () => showShip(shipIndex - 1));
listen($('.next'), 'click', () => showShip(shipIndex + 1));
shipControls.forEach((button, i) => listen(button, 'click', () => showShip(i)));
viewControls.forEach((button, i) => listen(button, 'click', () => showShip(shipIndex, i)));
listen($('.slider'), 'keydown', event => {
  if (event.key === 'ArrowRight') showShip(shipIndex + 1);
  if (event.key === 'ArrowLeft') showShip(shipIndex - 1);
});
let start;
listen($('.hero'), 'touchstart', event => {
  start = event.touches.length === 1 && !event.target.closest('a,button') ? event.touches[0] : null;
});
listen($('.hero'), 'touchend', event => {
  if (!start) return;
  const dx = event.changedTouches[0].clientX - start.clientX;
  const dy = event.changedTouches[0].clientY - start.clientY;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 2) showShip(shipIndex - Math.sign(dx));
  start = null;
});
listen(sample, 'click', () => {
  if (!effect.paused) return stopEffect();
  effect.src = ships[shipIndex].sound + '.mp3';
  pressed(sample, true);
  effect.play().catch(error => {
    if (error.name === 'AbortError') return;
    stopEffect();
    report('Audio unavailable. Please try again.');
  });
});

function openClip(key) {
  stopEffect();
  ambience.pause();
  player.classList.toggle('portrait', key === 'blockade' || key === 'deck');
  $('#clip-name').textContent = clips[key][0];
  $('#clip-info').textContent = clips[key][1];
  video.poster = key + '.webp';
  video.src = key + '.mp4';
  player.showModal();
  video.play().catch(error => {
    if (error.name === 'NotSupportedError') {
      const link = document.createElement('a');
      link.href = video.src;
      link.textContent = 'Open video file';
      link.style.textDecoration = 'underline';
      $('#clip-info').replaceChildren(link);
    }
  });
}
$$('[data-clip]').forEach(button => listen(button, 'click', () => openClip(button.dataset.clip)));
listen($('#player button'), 'click', () => player.close());
listen(player, 'click', event => {
  const box = player.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) player.close();
});
listen(player, 'close', () => {
  video.pause();
  video.removeAttribute('src');
  video.load();
  setSound(ambientEnabled);
});
