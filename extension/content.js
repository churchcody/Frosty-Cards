// Frosty Cards Art: swap the placeholder card art on gloomhaven.smigiel.us
// for the real Gloomhaven 2nd Edition / Mercenary art.
//
// The app draws each card as an <svg viewBox="0 0 400 560"> (inside div.overlay-card,
// or a button in the play view)
// with an <image> (the placeholder art), <text> for name, level and initiative,
// and nested <svg> enhancement stickers in the same 400 x 560 space. We only
// change the <image> href and hide the app's own text; the stickers stay put.
(() => {
  const IMG_BASE = 'https://raw.githubusercontent.com/cmlenius/gloomhaven-card-browser/images/images/';
  const DATA = self.FROSTY_CARD_DATA || {};
  const norm = (s) => String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

  // Small spelling differences between the two sites (e.g. "speciments").
  function editDistance(a, b) {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function findPath(classId, name) {
    const cards = (DATA[classId] || {}).cards || {};
    if (cards[name]) return cards[name];
    let best = '', bestD = 3;
    for (const [n, path] of Object.entries(cards)) {
      const d = editDistance(n, name);
      if (d < bestD) { best = path; bestD = d; }
    }
    return bestD <= 2 ? best : '';
  }

  // card name -> [classId, ...]
  const byName = {};
  for (const [cid, cls] of Object.entries(DATA)) {
    for (const name of Object.keys(cls.cards)) (byName[name] = byName[name] || []).push(cid);
  }

  // The placeholder URL is /card-image/<campaign>/<a>/<b>.image.webp. Remember
  // which class each <a> turned out to be, for cards shown on their own.
  const classByGroup = {};
  const groupOf = (href) => (String(href).match(/\/card-image\/[^/]+\/([^/]+)\//) || [])[1] || '';

  function cardParts(svg) {
    const image = svg.querySelector(':scope > image');
    const texts = [...svg.querySelectorAll(':scope > text')];
    const nameEl = texts.find((t) => t.getAttribute('y') === '34' && t.getAttribute('x') === '50%');
    return { image, texts, name: nameEl ? norm(nameEl.textContent) : '' };
  }

  function originalHref(image) {
    const href = image.getAttribute('href') || '';
    return href.startsWith(IMG_BASE) ? image.dataset.frostyOrig || '' : href;
  }

  // Pick the class shared by most of the cards shown together.
  function majorityClass(names) {
    const votes = {};
    for (const n of names) for (const cid of byName[n] || []) votes[cid] = (votes[cid] || 0) + 1;
    let best = '', top = 0;
    for (const [cid, v] of Object.entries(votes)) if (v > top) { best = cid; top = v; }
    return best && top >= Math.max(1, Math.ceil(names.length * 0.6)) ? best : '';
  }

  function apply(svg, parts, classId) {
    const path = classId && findPath(classId, parts.name);
    const { image } = parts;
    if (path) {
      const want = IMG_BASE + path;
      if (image.getAttribute('href') !== want) {
        image.dataset.frostyOrig = originalHref(image);
        image.setAttribute('href', want);
        image.setAttribute('height', '100%');
        image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      }
      for (const t of parts.texts) t.style.display = 'none'; // the real art has them
      svg.dataset.frosty = classId;
    } else if (svg.dataset.frosty) {
      // This element now shows a card we don't know: put the app's version back.
      if (image.dataset.frostyOrig) image.setAttribute('href', image.dataset.frostyOrig);
      for (const t of parts.texts) t.style.display = '';
      delete svg.dataset.frosty;
    }
  }

  function run() {
    const groups = new Map();
    // Any ability card, wherever the app shows it (character page, play view,
    // pop-ups): an <svg> with the card <image> and the name <text> at the top.
    for (const image of document.querySelectorAll('svg > image')) {
      const href = image.getAttribute('href') || '';
      if (!href.includes('/card-image/') && !image.dataset.frostyOrig) continue;
      const svg = image.parentElement;
      const parts = cardParts(svg);
      if (!parts.image || !parts.name) continue;
      const container = svg.parentElement.parentElement;
      if (!groups.has(container)) groups.set(container, []);
      groups.get(container).push({ svg, parts });
    }
    for (const list of groups.values()) {
      let cls = majorityClass(list.map((c) => c.parts.name));
      const g = groupOf(originalHref(list[0].parts.image));
      if (cls && g) classByGroup[g] = cls;
      if (!cls && g && classByGroup[g]) cls = classByGroup[g];
      if (!cls && list.length === 1) {
        const only = byName[list[0].parts.name];
        if (only && only.length === 1) cls = only[0];
      }
      for (const c of list) apply(c.svg, c.parts, cls);
    }
  }

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; run(); });
  };
  new MutationObserver(schedule).observe(document.body, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href'],
  });
  run();
})();
