// Christmas season block: silent clip plays only while visible; the block leaves at its expiry.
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
  if (!video) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false, userPaused = false, selfPausing = false;
  const sync = () => {
    if (!block.isConnected) return;
    if (visible && !document.hidden && !userPaused && !reduced.matches && !navigator.connection?.saveData) {
      const playing = video.play();
      if (playing?.catch) playing.catch(() => {});
    } else if (!video.paused) { selfPausing = true; video.pause(); }
  };
  video.addEventListener('pause', () => { if (selfPausing) selfPausing = false; else if (!video.ended) userPaused = true; });
  video.addEventListener('play', () => { userPaused = false; });
  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; sync(); }, { threshold: 0.35 }).observe(video);
  }
})();
