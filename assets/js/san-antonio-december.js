// San Antonio December: the anniversary block leaves at its expiry; clips play muted only while visible.
(() => {
  const anniversary = document.querySelector('[data-sa-anniversary]');
  const expiry = Date.parse(anniversary?.dataset.saExpiresAt || '');
  const expire = () => {
    if (anniversary?.isConnected && Number.isFinite(expiry) && Date.now() >= expiry) anniversary.remove();
  };
  expire();
  addEventListener('pageshow', expire);
  addEventListener('focus', expire);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => reduced.matches || navigator.connection?.saveData;
  const videos = [...document.querySelectorAll('[data-sa-video]')];
  if (!videos.length || !('IntersectionObserver' in window)) return;
  const state = new Map(videos.map(video => [video, { visible: false, userPaused: false, selfPausing: false }]));
  const sync = video => {
    const s = state.get(video);
    if (!video.isConnected) return;
    if (s.visible && !document.hidden && !quiet() && !s.userPaused) {
      const p = video.play(); if (p?.catch) p.catch(() => {});
    } else if (!video.paused) { s.selfPausing = true; video.pause(); }
  };
  for (const video of videos) {
    const s = state.get(video);
    video.addEventListener('pause', () => { if (s.selfPausing) s.selfPausing = false; else if (!video.ended) s.userPaused = true; });
    video.addEventListener('play', () => { s.userPaused = false; });
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) { state.get(entry.target).visible = entry.isIntersecting; sync(entry.target); }
  }, { threshold: 0.4 });
  videos.forEach(video => observer.observe(video));
  const all = () => videos.forEach(sync);
  document.addEventListener('visibilitychange', all);
  reduced.addEventListener('change', all);
})();
