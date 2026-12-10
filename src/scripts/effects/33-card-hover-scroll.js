/* ── 33. PROJECT CARDS — SCROLL THE REAL SITE ──────────────────
   A project card scrolls the page inside its browser window from top to
   bottom, so a visitor sees a whole site, not one screen. A card with a
   phone beside the window (.ss-phone) scrolls the site's phone view in
   step with it.

   The full-page captures (img/scroll-*.webp: desktop 720px wide, phone
   view scroll-*-m.webp 360px wide, ~50-250 KB each) are only fetched the
   first time a card plays, so they cost nothing for anyone who never
   gets that far. Once decoded a layer gets .is-ready and CSS does the
   rest: the background glides from top to bottom while the card plays,
   and back up when it stops. The glide time scales with the capture's
   length; a card's layers share the longest one (--dur on the card), so
   the window and the phone reach the bottom together.

   What "plays" means:
     mouse / trackpad  while the card is hovered (CSS :hover).
     touch             there is no hover, so the card nearest the middle
                       of the screen plays (.is-playing) after it has
                       rested there a moment, along with any card beside
                       it in the same row. A quick flick past a card
                       fetches nothing.

   Skipped entirely for reduced motion (CSS hides the layer, so it is not
   fetched either) and, on touch, for Save-Data connections.
══════════════════════════════════════ */
(function(){
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const cards = new Map();   // card -> its scroll layers
  document.querySelectorAll('.ss-scroll[data-src]').forEach(layer => {
    const card = layer.closest('.proj-card');
    if (!card) return;
    if (!cards.has(card)) cards.set(card, []);
    cards.get(card).push(layer);
  });
  if (!cards.size) return;

  const loaded = new WeakSet();
  function load(card){
    if (loaded.has(card)) return;
    loaded.add(card);
    let longest = 0;
    cards.get(card).forEach(layer => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const ratio = img.naturalHeight / img.naturalWidth;   // desktop ~1.2 per screen, phone ~2.2
        longest = Math.max(longest, Math.min(14, Math.max(4, ratio * 1.6)));
        card.style.setProperty('--dur', longest.toFixed(1) + 's');
        layer.style.backgroundImage = 'url("' + img.src + '")';
        layer.classList.add('is-ready');
      };
      img.src = layer.dataset.src;
    });
  }

  if (hover) {
    cards.forEach((layers, card) => card.addEventListener('pointerenter', () => load(card)));
    return;
  }

  // Touch: play the card resting nearest the middle of the screen.
  const conn = navigator.connection;
  if ((conn && conn.saveData) || !('IntersectionObserver' in window)) return;
  const inBand = new Set();
  let playing = new Set(), timer = 0;
  function pick(){
    const mid = window.innerHeight / 2;
    const dist = new Map();
    let bestD = Infinity;
    inBand.forEach(card => {
      const r = card.querySelector('.proj-thumb').getBoundingClientRect();
      const d = Math.abs(r.top + r.height / 2 - mid);
      dist.set(card, d);
      if (d < bestD) bestD = d;
    });
    // Cards sharing the winning row (two-column tablet grid) play together.
    const next = new Set();
    dist.forEach((d, card) => { if (d - bestD < 24) next.add(card); });
    playing.forEach(card => { if (!next.has(card)) card.classList.remove('is-playing'); });
    next.forEach(card => { load(card); card.classList.add('is-playing'); });
    playing = next;
  }
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const card = e.target.closest('.proj-card');
      if (e.isIntersecting) inBand.add(card); else inBand.delete(card);
    });
    clearTimeout(timer);
    timer = setTimeout(pick, 350);
  }, { rootMargin: '-25% 0px -25% 0px', threshold: 0.5 });
  cards.forEach((layers, card) => {
    const thumb = card.querySelector('.proj-thumb');
    if (thumb) io.observe(thumb);
  });
})();
