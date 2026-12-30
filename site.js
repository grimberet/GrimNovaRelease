'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const listen = (element, name, fn) => element.addEventListener(name, fn);
const pressed = (element, value) => element.setAttribute('aria-pressed', String(value));
const ships = [
  {
    name: 'Judgement', status: 'Precision  /  Bow battery',
    text: 'Judgement rewards a clean line of fire. The stock bow gun can punch through an escort and hit the relay behind it. Cut thrust and drift past the patrol as you line up the next shot.',
    sound: 'rail', cue: 'Hear the bow gun'
  },
  {
    name: 'Nemesis', status: 'Flight operations  /  Two squadrons',
    text: 'A deep launch channel cuts through the bow. Nemesis starts with two squadrons and a flight director. Expand storage to carry Charlie as relief. Upgrade Flight Ops Control to fly all three squadrons together.',
    sound: 'wing_launch', cue: 'Hear a fighter launch'
  },
  {
    name: 'Leviathan', status: 'Broadside  /  Heavy armor',
    text: 'Leviathan starts with heavier armor and faster broadside reloads. Bring the ship alongside a patrol and let the entire broadside fire at once.',
    sound: 'broadside', cue: 'Hear the broadside'
  }
];
const angles = ['front', 'top', 'rear'];
const perspectives = ['seen from the bow', 'seen from above', 'seen from the stern'];
const clips = {
  'clear-orders': ['Clear Orders', [
    [0, 'Spot the wreck · 61.3'],
    [4, 'Check Port 7 · 61.3'],
    [7, 'Resume flight · 61.3'],
    [9, 'Weigh the salvage · 61.3'],
    [15, 'Take less alloy · 61.3'],
    [21, 'Price an upgrade · 61.3']
  ], 'clear-613', 'clear-613-fire.webp'],
  'orders-confirmed': ['Orders Confirmed', [
    [0, 'Check the Vale 4 · 61.2'],
    [2, 'Compare and fit · 61.2'],
    [12, 'Enter the blockade · 61.2'],
    [16, 'Inspect Port 7 · 61.2'],
    [22, 'Review salvage · 61.2'],
    [28, 'Change the load · 61.2']
  ], 'orders-612', 'orders-612-wreck.webp'],
  'second-sortie': ['Second Sortie', [
    [0, 'Recover the Vale 4 · 61.1'],
    [3, 'Find it in Inventory · 61.1'],
    [9, 'Try Port 7 · 61.1'],
    [18, 'Choose a route · 61.1'],
    [24, 'Run the blockade · 61.1'],
    [30, 'Inspect P07 · 61.1']
  ], 'sortie-611', 'sortie-611-fire.webp'],
  'clear-to-sail': ['Clear to Sail', [
    [0, 'Incoming fire · 60.2'],
    [6, 'Patch the guns · 60.2'],
    [10, 'Recall both groups · 60.2'],
    [15, 'Bring Alpha home · 60.2'],
    [19, 'Use the last kit · 60.2'],
    [24, 'Salvage & service · 60.2']
  ], 'sail-602', 'sail-602-warning.webp'],
  'carrier-command': ['Carrier Command', [
    [0, 'Break the line · 59.7'],
    [6, 'Rotate the hull · 59.8'],
    [11, 'Try a launcher · 59.8'],
    [18, 'Enter the cradles · 60'],
    [25, 'Walk to Flight Ops · 60'],
    [32, 'Return to battle · 59.7']
  ], 'command-60', 'command-60.webp'],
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
const video = $('#player video');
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
    ? 'Swing wide and leave the relay intact. The patrol can close in as you turn. Keep incoming missiles inside your point-defense arcs.'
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

const jump = $('#jump');

let cueList;
let startingAt = 0;
let buffering;
let localMovie;
function selectScene() {
  if (!cueList || !player.open || video.seeking || startingAt) return;
  let active = 0;
  while (active + 1 < cueList.length && video.currentTime >= cueList[active + 1][0]) active++;
  if (jump.selectedIndex !== active) jump.selectedIndex = active;
}
const videoStatus = $('#clip-info');
let watchdog;
let alternate = false;
function recoverVideo() {
  if (!player.open) return;
  clearTimeout(watchdog);
  buffering?.abort();
  buffering = null;
  player.removeAttribute('aria-busy');
  if (localMovie) URL.revokeObjectURL(localMovie);
  localMovie = null;
  if (alternate || !video.canPlayType('video/webm; codecs="vp9"')) {
    videoStatus.textContent = 'Try a direct link below.';
    return;
  }
  alternate = true;
  startingAt = startingAt || video.currentTime || 0;
  videoStatus.textContent = 'Trying WebM…';
  video.dataset.file = video.dataset.alternate;
  video.src = video.dataset.file;
  playClip();
}
function watchLoad() {
  clearTimeout(watchdog);
  if (!player.open) return;
  watchdog = setTimeout(() => {
    if (player.open && (buffering || (!video.paused && video.readyState < 3))) recoverVideo();
  }, 12000);
}
function playClip() {
  if (buffering) return;
  watchLoad();
  video.play().catch(error => {
    if (player.open && error.name === 'NotAllowedError') videoStatus.textContent = 'Tap play to start.';
  });
}
listen(video, 'waiting', watchLoad);
listen(video, 'playing', () => {
  clearTimeout(watchdog);
  videoStatus.textContent = '';
});
// When a server ignores byte ranges the browser can report a zero-length
// seekable range. Buffer only the recording the visitor asked to jump into.
async function bufferRecording() {
  const request = new AbortController();
  buffering = request;
  video.pause();
  // Release the initial stream before requesting the complete file.
  video.removeAttribute('src');
  video.load();
  watchLoad();
  player.setAttribute('aria-busy', 'true');
  const info = $('#clip-info');
  const previous = info.textContent;
  info.textContent = 'Loading scene…';
  try {
    const response = await fetch(video.dataset.file, {signal: request.signal});
    if (!response.ok) throw new Error('Video unavailable');
    const data = await response.blob();
    if (request.signal.aborted || !player.open) return;
    localMovie = URL.createObjectURL(data);
    video.src = localMovie;
    info.textContent = previous;
    buffering = null;
    playClip();
  } catch (error) {
    if (request.signal.aborted) return;
    buffering = null;
    recoverVideo();
  } finally {
    if (!request.signal.aborted) player.removeAttribute('aria-busy');
  }
}
function seekClip(time) {
  startingAt = time;
  if (!video.readyState || buffering) return;
  const ranges = video.seekable;
  if (!localMovie && time && ranges.length && ranges.end(ranges.length - 1) === 0) {
    bufferRecording();
    return;
  }
  video.currentTime = time;
  startingAt = 0;
}
function openClip(key, cue = 0) {
  stopEffect();
  ambience.pause();
  const [name, scenes, base, poster] = clips[key];
  cueList = scenes;
  startingAt = scenes?.[cue]?.[0] || 0;
  player.classList.toggle('tall', !!scenes || key === 'deck');
  player.classList.toggle('chaptered', !!scenes);
  player.classList.toggle('command-reel', !!scenes);
  alternate = false;
  $('#clip-name').textContent = name;
  videoStatus.textContent = 'Loading…';
  $('.scrub').hidden = !scenes;
  jump.replaceChildren();
  if (scenes) {
    scenes.forEach(([time, title], i) => {
      const stamp = '00:' + String(Math.round(time)).padStart(2, '0');
      jump.add(new Option(stamp + '   ' + title, String(i)));
    });
    jump.selectedIndex = cue;
  }
  player.showModal();
  video.poster = poster;
  video.dataset.file = base + '.mp4';
  video.dataset.alternate = base + '.webm';
  $('.video-help a:first-of-type').href = video.dataset.file;
  $('.video-help a:last-of-type').href = video.dataset.alternate;
  video.src = video.dataset.file;
  playClip();
}
listen(video, 'loadedmetadata', () => {
  if (startingAt) seekClip(startingAt);
});
listen(video, 'error', () => { if (video.error && video.hasAttribute('src')) recoverVideo(); });
listen(video, 'timeupdate', selectScene);
listen(jump, 'change', () => {
  seekClip(cueList[jump.selectedIndex][0]);
  playClip();
});
$$('[data-clip]').forEach(button => {
  button.setAttribute('aria-haspopup', 'dialog');
  listen(button, 'click', event => {
    if (!player.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    openClip(button.dataset.clip, Number(button.dataset.cue || 0));
    event.preventDefault();
  });
});
listen($('#player button'), 'click', () => player.close());
listen(player, 'click', event => {
  const box = player.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) player.close();
});
listen(player, 'close', () => {
  clearTimeout(watchdog);
  buffering?.abort();
  buffering = null;
  player.removeAttribute('aria-busy');
  startingAt = 0;
  cueList = null;
  video.pause();
  video.removeAttribute('src');
  video.load();
  if (localMovie) URL.revokeObjectURL(localMovie);
  localMovie = null;
  setSound(ambientEnabled);
});

// The hero highlights the three carriers. Opening the viewer selects that hull.
const showcase = [
  {index: 1, role: 'Fighter carrier'},
  {index: 0, role: 'Precision fire'},
  {index: 2, role: 'Heavy broadside'}
];
const posters = $$('.poster');
const hero = $('.hero');
let slide = 0;
function showCarrier(step) {
  slide = (slide + step + showcase.length) % showcase.length;
  const image = posters[slide];
  const reveal = () => {
    if (image !== posters[slide]) return;
    const {index, role} = showcase[slide];
    posters.forEach(img => img.classList.toggle('active', img === image));
    $('#featured').textContent = ships[index].name;
    $('#station').textContent = role;
    $('.counter b').textContent = '0' + (slide + 1);
    hero.removeAttribute('aria-busy');
  };
  if (image.complete && image.naturalWidth) return reveal();
  hero.setAttribute('aria-busy', 'true');
  image.onload = reveal;
  image.onerror = () => {
    image.removeAttribute('src');
    if (image !== posters[slide]) return;
    slide = posters.findIndex(img => img.classList.contains('active'));
    hero.removeAttribute('aria-busy');
    report('Unable to load this carrier.');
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
bindCarousel(hero, '.prev', '.next', showCarrier);

// Illustrate standing orders without promising fixed values across different fits.
const officers = {
  ross: {
    duty: 'Ross checks the hangar queue. Down in the Foundry, Moira recognizes the aircraft she cleared yesterday. It’s back with the same fault.',
    connection: ['#journal', 'Read the Shipyard Journal'],
    replies: ['Fast turns. Tell Moira to expect them back rough.', 'I’ll send two hands down to the Foundry.', 'Regular rotation. I’ll take the next watch.'],
    name: 'Cmdr. Imani Ross', job: 'Flight Ops', system: 'Sortie tempo',
    quote: 'The new pilots still write their names on the canopy. Makes my job harder. How hard do you want me to push them?',
    orders: [
      ['Turn them around fast', 'Fighters rearm sooner and accumulate wear faster.'],
      ['Give the shop more hands', 'More hands at the bench shorten repairs. Rearming takes longer.'],
      ['Keep the regular rotation', 'Standard rearm and maintenance times.']
    ]
  },
  vale: {
    duty: 'Vale keeps the relay in her sights as Judgement turns. Pike has already taken a line off the gun deck for Cold Store. The clinic needs that power all the way in.',
    connection: ['#mission', 'Check Vale’s approach to the relay'],
    replies: ['Bow first. Give me the escort and the relay in one line.', 'Pulse first. Tell Ross to keep the flight close.', 'Standard cycle. I’ll call the turn.'],
    name: 'Lt. Sera Vale', job: 'Tactical', system: 'Capacitor draw',
    quote: 'The clinic sent back a list of names. Every one of them made it to morning. I keep it under the gun plot.',
    orders: [
      ['Prioritize the bow gun', 'The bow gun reloads sooner. Pulse takes longer to recharge.'],
      ['Keep Pulse ready', 'Pulse comes back sooner at the cost of a slower bow gun cycle.'],
      ['Keep the standard cycle', 'Both systems keep their usual timing.']
    ]
  },
  pike: {
    duty: 'Pike ran a cable from the gun deck to keep the medicine cold. On Deck 12, the coffee he brought Duval is still sitting beside her pump.',
    connection: ['#workshop', 'Find Duval in Coolant'],
    replies: ['Two kits for coils. I’ll break the seals myself.', 'I’ll put both kits by the hatch. Keep them clear of the cold line.', 'Leave the lockers shut. I’ll check on Duval.'],
    name: 'Chief Oren Pike', job: 'Power', system: 'Stores allocation',
    quote: 'Those crates need power all the way in. I can strip two kits for shield coils. Or keep more steel for the patch crews.',
    orders: [
      ['Wind extra shield coils', 'Stronger shields leave two fewer kits for hull repairs.'],
      ['Pack the repair lockers', 'Take two more repair kits at the cost of shield capacity.'],
      ['Leave stores as they are', 'Keep the reactor and repair bay settings.']
    ]
  }
};
const roster = $$('.roster button');
const orders = $$('#crew .orders button');
const currentOrders = {ross: 2, vale: 2, pike: 2};
let onDuty = 'ross';
function giveOrder(index) {
  currentOrders[onDuty] = index;
  orders.forEach((button, i) => pressed(button, i === index));
  const member = officers[onDuty];
  $('#result').textContent = member.orders[index][1];
  $('#reply').textContent = member.name.split(' ').pop() + ' · “' + member.replies[index] + '”';
}
function showOfficer(key) {
  onDuty = key;
  $('.watch-art img').src = key + '.webp';
  const member = officers[key];
  roster.forEach(button => pressed(button, button.dataset.officer === key));
  $('#speaker').textContent = member.name + '  /  ' + member.job;
  $('#message').textContent = '“' + member.quote + '”';
  $('#duty').textContent = member.duty;
  $('#connection').href = member.connection[0];
  $('#connection').textContent = member.connection[1];
  $('#sys-name').textContent = member.system;
  orders.forEach((button, i) => { button.textContent = member.orders[i][0]; });
  giveOrder(currentOrders[key]);
}
roster.forEach(button => listen(button, 'click', () => showOfficer(button.dataset.officer)));
orders.forEach((button, i) => listen(button, 'click', () => {
  giveOrder(i);
  const result = $('#reply');
  if (result.getBoundingClientRect().bottom > innerHeight - 16) {
    result.scrollIntoView({block: 'nearest'});
  }
}));
$$('.byline, .actions a[href="#fleet"]').forEach(link => listen(link, 'click', () => {
  const active = posters.findIndex(img => img.classList.contains('active'));
  showShip(showcase[active].index);
}));

const fitChoices = $$('.bay-options button');
const fitText = [
  $('#fit').textContent,
  'Spend three power units for 24 extra shield points. The bank takes the bay Bravo would use.',
  'Use two power units for a workshop. Carry ten repair kits on standard orders and get fighters out of the shop sooner.'
];
fitChoices.forEach((button, index) => listen(button, 'click', () => {
  fitChoices.forEach((choice, i) => pressed(choice, i === index));
  $('.module').dataset.fit = String(index);
  $('#fit').textContent = fitText[index];
}));

// A reversible web demonstration. The actual ship order is permanent.
const repairs = $$('.work-orders .orders button');
const sign = $('#sign');
const receipt = $('#receipt');
const note = receipt.textContent;
const results = [
  'Pressure bottle fitted. Shield restart drops from 9.0 to 8.5 seconds after a hit. You gain half a second.',
  'Bleed line fitted. Recovery rises from 0.65 to 0.70 shield points per second, a gain of 0.05.'
];
let selection = -1;
let signed = false;
repairs.forEach((button, index) => listen(button, 'click', () => {
  selection = index;
  repairs.forEach((choice, i) => pressed(choice, i === index));
  sign.disabled = false;
  receipt.textContent = note;
}));
listen(sign, 'click', () => {
  signed = !signed;
  repairs.forEach(button => {
    button.disabled = signed;
    if (!signed) pressed(button, false);
  });
  receipt.textContent = signed ? results[selection] : note;
  sign.textContent = signed ? 'Reset preview' : 'Sign order';
  if (!signed) {
    selection = -1;
    sign.disabled = true;
    repairs[0].focus({preventScroll:true});
  }
});

// Keep the original links usable even without the viewer.
const viewer = $('#frame-view');
const journalFrames = $$('.frames a');
let activeFrames = [];
const closeFrame = $('#frame-view button');
let frameIndex = 0;
function displayFrame(index) {
  frameIndex = (index + activeFrames.length) % activeFrames.length;
  const link = activeFrames[frameIndex];
  const image = $('#frame-view img');
  image.alt = link.querySelector('img').alt;
  image.src = link.href;
  $('#frame-view .full-frame').href = link.href;
  $('#frame-name').textContent = link.textContent;
  $('#frame-view span').textContent = (frameIndex + 1) + ' / ' + activeFrames.length;
}
journalFrames.forEach(link => {
  link.setAttribute('aria-haspopup', 'dialog');
  listen(link, 'click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    activeFrames = Array.from(link.closest('.frames').querySelectorAll('a'));
    displayFrame(activeFrames.indexOf(link));
    viewer.showModal();
  });
});
listen(closeFrame, 'click', () => viewer.close());
bindCarousel(viewer, '.frame-controls:last-child button:first-child', '.frame-controls:last-child button:last-child', step => displayFrame(frameIndex + step));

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
  if (visible && !document.hidden && !reduceMotion.matches && !player.open && !panorama.open && !viewer.open) {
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
  [panorama, player, viewer].forEach(item => dialogs.observe(item, {attributes: true, attributeFilter: ['open']}));
  listen(document, 'visibilitychange', refreshEffects);
  listen(reduceMotion, 'change', refreshEffects);
}
