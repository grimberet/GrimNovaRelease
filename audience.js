(() => {
  'use strict';
  // Public values only. Each service stays disabled until configured.
  const kitUrl = '';
  const projectToken = '';
  const region = 'us';

  const get = selector => document.querySelector(selector);
  const privacy = get('#privacy');
  document.querySelectorAll('.privacy-link').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => privacy.showModal());
  });

  const links = [get('#release-link'), get('#launch a')];
  if (/^https:\/\/[a-z0-9-]+\.(kit\.com|ck\.page|kit\.co)\/[a-zA-Z0-9_/-]+$/.test(kitUrl)) {
    links.forEach(link => {
      link.href = kitUrl;
      link.rel = 'noreferrer';
      link.textContent = 'Notify me at launch';
    });
    get('#launch').hidden = get('#kit-info').hidden = false;
  }

  if (!/^phc_[A-Za-z0-9_-]{20,}$/.test(projectToken) || !['us','eu'].includes(region)) return;
  const status = get('#metrics-status');
  get('#metrics-info').hidden = false;
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') {
    status.textContent = 'Analytics are off because of your browser privacy settings.';
    return;
  }
  if (!window.crypto?.randomUUID || !window.fetch) return;
  const key = 'grimnova.metrics.v1';
  const prompt = get('#metrics');
  const video = get('#player video');
  let visit, observer;
  const seen = new Set();
  function source() {
    const known = ['reddit','youtube','discord','instagram','facebook','tiktok','x','steam','google','bing','bluesky'];
    const tag = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
    if (known.includes(tag)) return tag;
    if (!document.referrer) return 'direct';
    const host = new URL(document.referrer).hostname;
    return known.find(name => host === name+'.com' || host.endsWith('.'+name+'.com')) || 'other';
  }
  function track(event, properties = {}) {
    if (!visit) return;
    fetch('https://' + region + '.i.posthog.com/i/v0/e/', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true,
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        api_key: projectToken, event, distinct_id: visit,
        properties: {...properties, source: source(), layout: innerWidth <= 768 ? 'compact' : 'wide',
          $process_person_profile: false, $geoip_disable: true}
      })
    }).catch(() => {});
  }
  function once(event, properties) {
    if (!visit || seen.has(event)) return;
    seen.add(event);
    track(event, properties);
  }
  function apply(choice) {
    prompt.hidden = choice === 'yes' || choice === 'no';
    const enabled = choice === 'yes';
    status.textContent = enabled ? 'Analytics are on.' : 'Optional analytics are off.';
    if (enabled === !!visit) return;
    observer?.disconnect();
    seen.clear();
    visit = enabled ? crypto.randomUUID() : null;
    if (!visit) return;
    track('site_visit');
    if (!get('#launch').hidden && window.IntersectionObserver) {
      observer = new IntersectionObserver(entries => entries.forEach(entry => {
        if (entry.intersectionRatio < 0.5) return;
        track('launch_link_seen', {placement: entry.target === links[0] ? 'hero' : 'gameplay'});
        observer.unobserve(entry.target);
      }), {threshold: 0.5});
      links.forEach(link => observer.observe(link));
    }
  }
  get('#preferences').hidden = false;
  document.querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
    const choice = button.dataset.choice;
    try { localStorage.setItem(key, choice); } catch {}
    apply(choice);
    privacy.close();
  }));
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
  let saved;
  try { saved = localStorage.getItem(key); } catch {}
  apply(saved);

  if (!get('#launch').hidden) links.forEach((link, i) => link.addEventListener('click',
    () => track('launch_link_clicked', {placement: i ? 'gameplay' : 'hero'})));
  document.querySelectorAll('.ships button').forEach((button, i) => button.addEventListener('click',
    () => track('carrier_selected', {carrier: ['judgement','nemesis','leviathan'][i]})));
  document.querySelectorAll('[data-officer]').forEach(button => button.addEventListener('click',
    () => track('officer_selected', {officer: button.dataset.officer})));
  get('#sign').addEventListener('click', event => { if (!event.currentTarget.disabled) track('workshop_order'); });
  video.addEventListener('playing', () => once('gameplay_started'));
  video.addEventListener('error', () => { if (video.error) track('gameplay_error'); });
  video.addEventListener('ended', () => once('gameplay_ended'));
  video.addEventListener('timeupdate', () => {
    if (!visit || !(video.duration > 0)) return;
    let seconds = 0;
    for (let i = 0; i < video.played.length; i++) seconds += video.played.end(i) - video.played.start(i);
    for (const percent of [25,50,75]) {
      if (seconds * 100 >= video.duration * percent) once('gameplay_watched_' + percent);
    }
  });
})();
