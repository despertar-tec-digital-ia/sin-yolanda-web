// Text menus: clearing a search (Escape, the clear button, or erasing the text) returns the reader to the dish
// they were looking at before searching, instead of leaving them at the top of the menu.
// Runs after the menu's own search script and only adds this behaviour.
(() => {
  const input = document.querySelector('[data-menu-search] input');
  if (!input) return;
  const tools = document.querySelector('.digital-menu-tools');
  let saved = null;
  const remember = () => {
    if (input.value || saved) return;
    const probeY = Math.min(innerHeight - 1, (tools?.getBoundingClientRect().bottom ?? 0) + 24);
    const hit = document.elementFromPoint(innerWidth / 2, probeY);
    const anchor = hit?.closest('[data-menu-item], [data-menu-section], [data-menu-group]');
    saved = { y: scrollY, anchor, top: anchor?.getBoundingClientRect().top ?? 0 };
  };
  const restore = () => {
    if (input.value || !saved) return;
    const { y, anchor, top } = saved; saved = null;
    // The menu's own handler has already shown every dish again (it runs first), so the layout is final now.
    const back = () => window.scrollTo({ top: anchor?.isConnected ? anchor.getBoundingClientRect().top + scrollY - top : y, behavior: 'instant' });
    back();
    setTimeout(back, 60);
  };
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape') { restore(); return; }
    if (event.key.length === 1 || event.key === 'Backspace') remember();
  });
  input.addEventListener('beforeinput', remember);
  input.addEventListener('input', restore);
  input.form?.querySelector('button')?.addEventListener('click', restore);
  document.querySelector('[data-search-reset]')?.addEventListener('click', restore);
})();
