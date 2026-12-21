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
  vesper: ['The Vesper Run', 'Judgement breaks a relay, outruns the patrol and delivers 48 crates of medicine.'],
  blockade: ['Meet the blockade fleet', 'Nine hostile classes guard the route, from the fast Shrike to the Warden and its moving field.'],
  deck: ['Aboard Judgement', 'Set targets, route power and assign a flight wing. Silent footage from Android v0.5.0.']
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
  if (event.relatedTarget && !bar.contains(event.relatedTarget)) showMenu(false);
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
listen(window, 'resize', updateNav);
listen(window.matchMedia('(max-width: 900px)'), 'change', () => showMenu(false));
listen(window, 'load', updateNav);
listen(document, 'toggle', updateNav);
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

const tactics = $$('.tactics button');
const route = $('.chart svg');
const directLabel = route.getAttribute('aria-label');
const directText = $('#tactic').textContent;
const directPath = $('#approach').getAttribute('d');
tactics.forEach((button, index) => listen(button, 'click', () => {
  tactics.forEach((choice, i) => pressed(choice, i === index));
  $('#tactic').textContent = index
    ? 'Swing wide and leave the relay intact. The patrol can close in as you turn. Let your batteries screen the missiles.'
    : directText;
  $('#route-label').textContent = index ? 'Wide approach' : 'Direct approach';
  $('#approach').setAttribute('d', index ? 'M211 184 245 224 286 212 338 174' : directPath);
  $('#target').setAttribute('visibility', index ? 'hidden' : 'visible');
  route.setAttribute('aria-label', index ? 'Judgement swings below the third blockade to avoid the field on the way to Vesper Station.' : directLabel);
}));

let shipIndex = 0;
let angleIndex = 0;
const art = $$('.orbit');
const shipControls = $$('.ships button');
const viewControls = $$('.angles button');
const hull = $('#hull');
const diagram = $('.diagram');
const frames = $('.spin-frame');
const rotation = $('.rotate-controls');
const bearing = $('#bearing');
const hint = $('.spin-hint');
const frameCount = Number(bearing.max) + 1;
const spinView = angles.length;
let sprite;
let frame = 0;
let drag = null;

function drawFrame(value) {
  frame = (value % frameCount + frameCount) % frameCount;
  bearing.value = frame;
  const degrees = frame * 360 / frameCount;
  bearing.setAttribute('aria-valuetext', degrees + ' degrees');
  $('.degrees').textContent = degrees.toFixed(1).padStart(5, '0') + '°';
  $('.compass').style.transform = 'rotate(' + degrees + 'deg)';
  if (!sprite?.complete || !sprite.naturalWidth || angleIndex !== spinView) return;
  const ctx = frames.getContext('2d');
  const w = frames.width, h = frames.height;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(sprite, (frame % 6) * w, Math.floor(frame / 6) * h, w, h, 0, 0, w, h);
  diagram.classList.add('rotating');
  hint.textContent = 'Drag to rotate';
}

function selectView(angle) {
  angleIndex = angle;
  const ship = ships[shipIndex];
  const base = ship.name.toLowerCase();
  viewControls.forEach((button, i) => pressed(button, i === angle));
  rotation.hidden = angle !== spinView;
  diagram.setAttribute('aria-label', ship.name + ' carrier viewer');
  if (angle !== spinView) {
    diagram.classList.remove('rotating');
    hull.src = base + '-' + angles[angle] + '.webp';
    hull.alt = ship.name + ' ' + perspectives[angle];
    hint.textContent = 'Drag to rotate';
    return;
  }
  if (!sprite) {
    const image = new Image();
    sprite = image;
    hint.textContent = 'Loading rotation…';
    image.onload = () => {
      if (sprite === image && angleIndex === spinView) drawFrame(frame);
    };
    image.onerror = () => {
      if (sprite !== image) return;
      sprite = null;
      if (angleIndex !== spinView) return;
      drag = null;
      selectView(0);
      report('Rotation unavailable. You can still use the three fixed views.');
    };
    image.src = base + '-360.webp';
  } else if (!sprite.complete) {
    hint.textContent = 'Loading rotation…';
  }
  drawFrame(frame);
}

function showShip(index) {
  stopEffect();
  const nextIndex = (index + ships.length) % ships.length;
  if (nextIndex !== shipIndex) {
    drag = null;
    sprite = null;
    diagram.classList.remove('rotating');
    shipIndex = nextIndex;
    if (angleIndex === spinView) selectView(0);
  }
  const ship = ships[shipIndex];
  shipControls.forEach((button, i) => pressed(button, i === shipIndex));
  selectView(angleIndex);
  $('#ship-name').textContent = ship.name;
  $('#role').textContent = ship.status;
  $('#description').textContent = ship.text;
  $('#weapon span').textContent = ship.cue;
}
listen(bearing, 'input', () => drawFrame(Number(bearing.value)));
listen($('.rotate-controls button:first-child'), 'click', () => drawFrame(frame - 1));
listen($('.rotate-controls button:last-child'), 'click', () => drawFrame(frame + 1));
listen(diagram, 'pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  diagram.setPointerCapture(event.pointerId);
  drag = { x: event.clientX, y: event.clientY, initial: frame, id: event.pointerId, moving: false };
});
listen(diagram, 'pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  const dx = event.clientX - drag.x;
  if (!drag.moving) {
    if (Math.abs(dx) < 6 || Math.abs(event.clientY - drag.y) > Math.abs(dx)) return;
    drag.moving = true;
    if (angleIndex !== spinView) selectView(spinView);
  }
  const offset = Math.round(dx / diagram.clientWidth * frameCount);
  drawFrame(drag.initial + offset);
});
listen(diagram, 'lostpointercapture', () => { drag = null; });
shipControls.forEach((button, i) => listen(button, 'click', () => showShip(i)));
viewControls.forEach((button, i) => listen(button, 'click', () => selectView(i)));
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
  player.classList.toggle('tall', key === 'deck');
  $('#clip-name').textContent = clips[key][0];
  $('#clip-info').textContent = clips[key][1];
  const version = key === 'vesper' ? '?v=3' : '';
  video.poster = key + '.webp' + (key === 'deck' ? '' : '?v=3');
  video.src = key + '.mp4' + version;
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

// The watch is independent of the ship currently open in the fleet viewer.
const watch = [
  {
    name: 'Cmdr. Imani Ross', post: 'Air group',
    line: $('#dispatch').textContent
  },
  {
    name: 'Lt. Sera Vale', post: 'Tactical',
    line: 'Vale keeps a list of names under the gun plot. Everyone who lived through the night after your last delivery.'
  },
  {
    name: 'Chief Oren Pike', post: 'Engineering',
    line: 'Pike can strip two repair kits to boost the shields. If they fail, his crew patches the hull by hand.'
  }
];
// Size the row to the longest dispatch, even when the font or viewport changes.
for (const {line} of watch) {
  const measure = document.createElement('p');
  measure.setAttribute('aria-hidden', 'true');
  measure.textContent = line;
  $('.dispatch').append(measure);
}
const posters = $$('.poster');
const hero = $('.hero');
let officer = 0;
function changeWatch(step) {
  officer = (officer + step + watch.length) % watch.length;
  const image = posters[officer];
  const reveal = () => {
    if (image !== posters[officer]) return;
    const {name, post, line} = watch[officer];
    posters.forEach(img => img.classList.toggle('active', img === image));
    $('#featured').textContent = name;
    $('#station').textContent = post;
    $('#dispatch').textContent = line;
    $('.counter b').textContent = '0' + (officer + 1);
    hero.removeAttribute('aria-busy');
  };
  if (image.complete && image.naturalWidth) return reveal();
  hero.setAttribute('aria-busy', 'true');
  image.onload = reveal;
  image.onerror = () => {
    image.removeAttribute('src');
    if (image !== posters[officer]) return;
    officer = posters.findIndex(img => img.classList.contains('active'));
    hero.removeAttribute('aria-busy');
    report('Unable to load this portrait.');
  };
  if (!image.hasAttribute('src')) image.src = image.dataset.src;
}
function bindCarousel(element, prev, next, turn) {
  listen($(prev), 'click', () => turn(-1));
  listen($(next), 'click', () => turn(1));
  listen(element, 'keydown', event => {
    if (event.key === 'ArrowRight') turn(1);
    if (event.key === 'ArrowLeft') turn(-1);
  });
  let start;
  listen(element, 'touchstart', event => {
    start = event.touches.length === 1 && !event.target.closest('a,button') ? event.touches[0] : null;
  });
  listen(element, 'touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 2) turn(-Math.sign(dx));
    start = null;
  });
  listen(element, 'touchcancel', () => { start = null; });
}
bindCarousel(hero, '.prev', '.next', changeWatch);

const panorama = $('#panorama');
function displayArt() {
  const plate = art[shipIndex];
  art.forEach(image => image.classList.toggle('active', image === plate));
  $('#plate-name').textContent = ships[shipIndex].name;
  $('#plate-status').textContent = ships[shipIndex].status;
  plate.onerror = () => {
    plate.removeAttribute('src');
    if (plate !== art[shipIndex]) return;
    panorama.close();
    report('Artwork unavailable. You can still use the carrier viewer.');
  };
  if (!plate.hasAttribute('src')) plate.src = plate.dataset.src;
}
listen($('#in-orbit'), 'click', () => {
  displayArt();
  panorama.showModal();
});
listen($('.close-plate'), 'click', () => panorama.close());
listen(panorama, 'click', event => {
  if (event.target === panorama && !panorama.contains(document.elementFromPoint(event.clientX, event.clientY)?.parentElement)) {
    panorama.close();
  }
});
bindCarousel(panorama, '.plate-prev', '.plate-next', step => {
  showShip(shipIndex + step);
  displayArt();
});

// Short-lived sparks rise across the dark edge of the poster. No motion when
// off screen, behind a dialog or when the reader prefers reduced motion.
const canvas = $('.cinders');
const ctx = canvas.getContext('2d');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const sparks = [];
let lastTick = 0;
let visible = false;
let motion = 0;
function ember(randomAge) {
  const life = 2 + Math.random() * 4;
  const speed = 16 + Math.random() * 42;
  return {
    x: Math.random() * canvas.width, y: canvas.height * (.44 + Math.random() * .6),
    vx: -speed * (.26 + Math.random() * .5), vy: -speed,
    size: .5 + Math.random() ** 3 * 1.4, life, age: randomAge ? Math.random() * life : 0
  };
}
function paint(time) {
  motion = requestAnimationFrame(paint);
  if (time - lastTick < 40) return;
  const dt = Math.min(.1, (time - lastTick) / 1000);
  lastTick = time;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineCap = 'round';
  sparks.forEach((p, i) => {
    p.age += dt;
    if (p.age >= p.life) { sparks[i] = ember(false); return; }
    p.x += (p.vx + 8 * Math.sin(p.age * 5)) * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = Math.sin(Math.PI * p.age / p.life) * (.45 + .24 * Math.sin(p.age * 12));
    ctx.strokeStyle = p.size > 1 ? '#ff5928' : '#ffc391';
    ctx.lineWidth = p.size;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x - p.vx * .08, p.y - p.vy * .06);
    ctx.stroke();
  });
}
function refreshEffects() {
  cancelAnimationFrame(motion);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (visible && !document.hidden && !reduceMotion.matches && !player.open && !panorama.open) {
    motion = requestAnimationFrame(paint);
  }
}
if (ctx && 'ResizeObserver' in window && 'IntersectionObserver' in window) {
  new ResizeObserver(() => {
    canvas.width = hero.clientWidth;
    canvas.height = hero.clientHeight;
    sparks.length = 0;
    for (let i = 0; i < Math.min(78, canvas.width / 16); i++) sparks.push(ember(true));
    refreshEffects();
  }).observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refreshEffects();
  }).observe(hero);
  const dialogs = new MutationObserver(refreshEffects);
  [panorama, player].forEach(item => dialogs.observe(item, {attributes: true, attributeFilter: ['open']}));
  listen(document, 'visibilitychange', refreshEffects);
  listen(reduceMotion, 'change', refreshEffects);
}
