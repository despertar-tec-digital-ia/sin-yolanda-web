// Christmas season block: clips play only while visible; the block leaves at its expiry.
(() => {
  const block = document.querySelector('[data-christmas-season]');
  if (!block) return;
  const expiry = Date.parse(block.dataset.christmasExpiresAt || '');
  const expire = () => {
    if (Number.isFinite(expiry) && Date.now() >= expiry) { block.remove(); return true; }
    return false;
  };
  if (expire()) return;
  addEventListener('pageshow', expire);
  addEventListener('focus', expire);
  const video = block.querySelector('[data-christmas-video]');
  const ambient = block.querySelector('[data-christmas-ambient]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 901px)');
  let visible = false, userPaused = false, selfPausing = false;
  const quiet = () => reduced.matches || navigator.connection?.saveData;
  const play = media => { const p = media.play(); if (p?.catch) p.catch(() => {}); };
  const sync = () => {
    if (!block.isConnected) return;
    const on = visible && !document.hidden && !quiet();
    if (video) {
      if (on && !userPaused) play(video);
      else if (!video.paused) { selfPausing = true; video.pause(); }
    }
    // The blurred backdrop is decorative: wide screens only, never on reduced motion or data saver.
    if (ambient) {
      if (on && wide.matches) {
        if (!ambient.getAttribute('src')) ambient.src = ambient.dataset.src;
        play(ambient);
      } else if (!ambient.paused) ambient.pause();
    }
  };
  ambient?.addEventListener('playing', () => ambient.classList.add('is-playing'));
  video?.addEventListener('pause', () => { if (selfPausing) selfPausing = false; else if (!video.ended) userPaused = true; });
  video?.addEventListener('play', () => { userPaused = false; });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  wide.addEventListener('change', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { threshold: 0.25 }).observe(block);
  }
})();
