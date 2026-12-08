'use strict';

/* ------------------------------------------------------------------
 * Frosty Cards — ability card hand manager.
 *
 * Card data and art are loaded at runtime from the public
 * cmlenius/gloomhaven-card-browser repository (the data behind
 * gloomhavencards.com). Nothing is copied into this repo.
 * Player state is saved in this browser's localStorage.
 * ------------------------------------------------------------------ */

const DATA_BASE = 'https://raw.githubusercontent.com/cmlenius/gloomhaven-card-browser/main/data/';
const IMG_BASE = 'https://raw.githubusercontent.com/cmlenius/gloomhaven-card-browser/images/images/';

const SOURCES = [
  {
    game: 'gh2',
    label: 'Gloomhaven 2nd Edition',
    chars: 'characters/gloomhaven-2nd-edition.json',
    cards: 'character-abilities/gloomhaven-2nd-edition.json',
  },
  {
    game: 'merc',
    label: 'Mercenaries',
    chars: 'characters/mercenary.json',
    cards: 'character-abilities/mercenary.json',
  },
];

const DATA_KEY = 'frosty.data.v1';
const STATE_KEY = 'frosty.state.v1';
const DATA_MAX_AGE = 24 * 60 * 60 * 1000;
const HISTORY_LIMIT = 40;
const SCALE_KEY = 'frosty.scale.v1';
const SCALE_MIN = 0.6;
const SCALE_MAX = 2;
const SCALE_STEP = 0.1;

const ZONES = ['hand', 'played', 'active', 'discard', 'lost'];
const ZONE_LABEL = {
  hand: 'Hand',
  played: 'In play',
  active: 'Active',
  discard: 'Discard',
  lost: 'Lost',
};

/* ---------------------------- utilities ---------------------------- */

const $ = (sel) => document.querySelector(sel);

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function titleCase(text) {
  return text.replace(/(^|[\s-])([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());
}

function prettyClassName(name) {
  // "SilentKnife" -> "Silent Knife"
  return name.replace(/([a-z])([A-Z])/g, '$1 $2');
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}

function levelRank(level) {
  if (level === 'X') return 1.5;
  if (level === 'M') return 10;
  const n = Number(level);
  return Number.isFinite(n) ? n : 11;
}

let toastTimer = null;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

/* ---------------------------- card size ---------------------------- */

let cardScale = Number(localStorage.getItem(SCALE_KEY)) || 1;

function applyScale(next = cardScale) {
  cardScale = Math.round(Math.min(SCALE_MAX, Math.max(SCALE_MIN, next)) * 10) / 10;
  localStorage.setItem(SCALE_KEY, String(cardScale));
  document.documentElement.style.setProperty('--scale', String(cardScale));
  $('#size-pct').textContent = `${Math.round(cardScale * 100)}%`;
  document.querySelector('[data-action="size-down"]').disabled = cardScale <= SCALE_MIN;
  document.querySelector('[data-action="size-up"]').disabled = cardScale >= SCALE_MAX;
}

applyScale();

/* --------------------------- enhancements -------------------------- */

// Enhancements are deployed with the site in enhancements.json, so every
// player sees the same stickers. Types map to an icon and a readable label.
const ENHANCEMENT_TYPES = {
  plus1: ['+1', '+1'],
  attack: ['⚔', '+1 Attack'],
  move: ['🥾', '+1 Move'],
  range: ['🎯', '+1 Range'],
  heal: ['✚', '+1 Heal'],
  shield: ['🛡', '+1 Shield'],
  retaliate: ['↩', '+1 Retaliate'],
  target: ['👥', '+1 Target'],
  pierce: ['🗡', '+1 Pierce'],
  push: ['⇥', '+1 Push'],
  pull: ['⇤', '+1 Pull'],
  jump: ['🦘', 'Jump'],
  area: ['⬢', '+1 Area hex'],
  summon_hp: ['❤', '+1 Summon HP'],
  summon_move: ['🥾', '+1 Summon Move'],
  summon_attack: ['⚔', '+1 Summon Attack'],
  summon_range: ['🎯', '+1 Summon Range'],
  fire: ['🔥', 'Fire'],
  ice: ['❄', 'Ice'],
  air: ['💨', 'Air'],
  earth: ['🌿', 'Earth'],
  light: ['☀', 'Light'],
  dark: ['🌑', 'Dark'],
  wild: ['✳', 'Any element'],
  poison: ['☠', 'Poison'],
  wound: ['🩸', 'Wound'],
  muddle: ['💫', 'Muddle'],
  immobilize: ['⛓', 'Immobilize'],
  curse: ['💀', 'Curse'],
  bless: ['✨', 'Bless'],
  strengthen: ['💪', 'Strengthen'],
  ward: ['🔰', 'Ward'],
  regenerate: ['♻', 'Regenerate'],
};

// Official-style artwork for enhancements that have it; others use the emoji.
const ENHANCEMENT_SVGS = {
  poison: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 578.7 578.7" aria-hidden="true"><path d="M300 584.35a14.52 14.52 0 0 1-10.38-4.35L20 310.38a14.67 14.67 0 0 1 0-20.76L289.62 20a14.65 14.65 0 0 1 20.76 0L580 289.62a14.67 14.67 0 0 1 0 20.76L310.38 580a14.52 14.52 0 0 1-10.38 4.35" style="fill:#7c7f67;stroke:#ffd200;stroke-width:48;stroke-linejoin:round" transform="translate(-10.65 -10.65)"/><path d="M289.35 10.01a9.68 9.68 0 0 1 6.84 2.82l269.65 269.66a9.68 9.68 0 0 1 0 13.72L296.19 565.87a9.71 9.71 0 0 1-13.68 0L12.86 296.21a9.68 9.68 0 0 1 0-13.72L282.51 12.83a9.68 9.68 0 0 1 6.84-2.82m0-10a19.67 19.67 0 0 0-13.93 5.79L5.76 275.44a19.68 19.68 0 0 0 0 27.82l269.66 269.66a19.68 19.68 0 0 0 27.86 0l269.66-269.66a19.68 19.68 0 0 0 0-27.82L303.28 5.79A19.67 19.67 0 0 0 289.35 0" style="fill:#fff"/><path d="M458.55 261.45c-7.47-32.89-24.95-95.1-169.2-95.1s-161.71 62.21-169.22 95.1c-13.34 58.5 12.7 86.41 27.65 96.88C166.18 371.2 210 373.4 210 373.4s-5.91 40.77 0 47.57c13 14.94 141.45 16 158.72 0 6.63-6.08 0-47.57 0-47.57s43.82-2.2 62.18-15.07c14.94-10.47 41-38.38 27.65-96.88m-205.66 43a10 10 0 0 1 0 13.89 9.59 9.59 0 0 1-13.76 0l-.09-.09-24.57-27.56-24.12 27.79a10.56 10.56 0 0 1-7.35 2.91 10.4 10.4 0 0 1-7.34-2.91 9.74 9.74 0 0 1 0-14.31l.08-.09 27.86-24.27-27.58-24.46a10.38 10.38 0 0 1 0-14.1 9.29 9.29 0 0 1 13.67 0l24.74 27.73 24.27-27.82a10.41 10.41 0 0 1 14.44 0 9.94 9.94 0 0 1 0 14.31l-.08.09-27.78 24.27Zm55.68 62c-5.28 2.91-8.83-4.05-17.61-5.78-13.21-2.54-18.87 6.62-22.24 0-3.8-7.39 10.72-42.51 19.58-44.2s14.44 2.57 17.27 16c3.76 17.81 8.31 31 3 34m94.3-62a10 10 0 0 1 0 13.89 9.59 9.59 0 0 1-13.76 0l-.09-.09-24.56-27.56-24.11 27.77a10.72 10.72 0 0 1-14.69 0 9.85 9.85 0 0 1 0-14.31l.08-.09 27.86-24.27-27.6-24.46a10.4 10.4 0 0 1 0-14.1 9.24 9.24 0 0 1 6.84-3 9.34 9.34 0 0 1 6.84 3l24.73 27.73 24.28-27.82a10.4 10.4 0 0 1 14.43 0 9.94 9.94 0 0 1 0 14.31l-.08.09-27.78 24.27Z" style="fill:#fff"/></svg>',
};

function enhIconHtml(e) {
  return e.svg ? `<span class="enh-svg">${e.svg}</span>` : esc(e.icon);
}

const enh = { byCard: {}, unmatched: [], updated: '' };

function cardLookupKey(classId, name) {
  return `${classId}|${String(name).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}`;
}

function describeEnhancement(e) {
  const [icon, label] = ENHANCEMENT_TYPES[e.type] || ['✦', e.type || 'Enhancement'];
  // x/y (optional) place the sticker on the card, in a 400 x 560 card space.
  const placed = Number.isFinite(e.x) && Number.isFinite(e.y);
  return {
    icon,
    svg: ENHANCEMENT_SVGS[e.type] || '',
    label: e.label || label,
    half: e.half === 'bottom' ? 'bottom' : e.half === 'top' ? 'top' : '',
    pos: placed ? { left: (e.x / 400) * 100, top: (e.y / 560) * 100, size: ((e.size || 30) / 400) * 100 } : null,
  };
}

async function loadEnhancements() {
  let json = null;
  try {
    const res = await fetch(`enhancements.json?t=${Date.now()}`, { cache: 'no-store' });
    if (res.ok) json = await res.json();
  } catch (err) {
    console.warn('No enhancements loaded:', err);
  }
  applyEnhancements(json);
}

function applyEnhancements(json) {
  enh.byCard = {};
  enh.unmatched = [];
  enh.updated = (json && json.updated) || '';
  const byName = {};
  for (const card of Object.values(db.cards)) byName[cardLookupKey(card.classId, card.name)] = card.key;
  const classes = (json && json.cards) || {};
  for (const [classId, cards] of Object.entries(classes)) {
    for (const [name, list] of Object.entries(cards || {})) {
      if (!Array.isArray(list) || !list.length) continue;
      const key = byName[cardLookupKey(classId, name)];
      if (key) enh.byCard[key] = list.map(describeEnhancement);
      else enh.unmatched.push(`${classId}: ${name}`);
    }
  }
}

function enhancementChips(card) {
  const list = enh.byCard[card.key];
  if (!list) return hailMarks(card);
  const title = (e) => esc((e.half ? `${titleCase(e.half)}: ` : '') + e.label);
  // Stickers with a position sit exactly where they are on the physical card.
  const placed = list.filter((e) => e.pos).map((e) =>
    `<span class="enh-mark ${e.svg ? 'shape' : e.icon === '+1' ? 'plus' : ''}" title="${title(e)}"
      style="left:${e.pos.left}%;top:${e.pos.top}%;width:${e.pos.size}%">${enhIconHtml(e)}</span>`).join('');
  const loose = list.filter((e) => !e.pos);
  const chips = loose.length ? `<span class="enh-chips">${loose.map((e) =>
    `<span class="enh-chip" title="${title(e)}">${e.half ? `<span class="enh-half">${e.half === 'top' ? '▲' : '▼'}</span>` : ''}${enhIconHtml(e)}</span>`).join('')}</span>` : '';
  return placed + chips + hailMarks(card, list.filter((e) => e.pos));
}

/* ------------------- Hail enhancing every card ---------------------- */

// eslots.json: empty enhancement slots detected from the card art, as
// [x, y] centres in fractions of the card size. Summon cards and
// area-hex slots are left out. Hail (HA) can't use this on her own cards.
const HAIL_KEY = 'frosty.hailAll.v1';
const eslots = { cards: {} };
let hailAll = localStorage.getItem(HAIL_KEY) === '1';

async function loadEslots() {
  try {
    const res = await fetch('eslots.json?v=3');
    if (res.ok) Object.assign(eslots, await res.json());
  } catch (err) {
    console.warn('No enhancement slot data:', err);
  }
}

function setHailAll(on) {
  hailAll = !!on;
  localStorage.setItem(HAIL_KEY, hailAll ? '1' : '0');
  document.body.classList.toggle('hail-all', hailAll);
}

// Always rendered; shown only while body.hail-all is set, so the toggle is instant.
function hailMarks(card, placed = []) {
  if (card.classId === 'HA') return '';
  const pts = eslots.cards[card.key];
  if (!pts) return '';
  const SIZE = 0.075; // of card width, same as a real sticker
  return pts.filter(([x, y]) => !placed.some((e) =>
    Math.abs((e.pos.left + e.pos.size / 2) / 100 - x) < 0.05 &&
    Math.abs((e.pos.top + (e.pos.size * 400 / 560) / 2) / 100 - y) < 0.05))
    .map(([x, y]) => `<span class="enh-mark plus hail-mark" title="Hail: +1"
      style="left:${((x - SIZE / 2) * 100).toFixed(2)}%;top:${((y - SIZE * 400 / 560 / 2) * 100).toFixed(2)}%;width:${SIZE * 100}%">+1</span>`).join('');
}

function hailControl(ch) {
  if (ch.classId === 'HA') return '';
  return `<span class="hail-toggle" title="Show +1 on every empty enhancement slot (not summon cards)">
    <span class="muted">Is Hail enhancing all cards?</span>
    <span class="seg">
      <button class="hail-yes" data-action="hail-all" data-on="1">YES</button><button class="hail-no" data-action="hail-all" data-on="0">NO</button>
    </span></span>`;
}

function enhancementsModal() {
  const groups = db.classes.map((cls) => {
    const cards = cls.cards.filter((c) => enh.byCard[c.key])
      .sort((a, b) => levelRank(a.level) - levelRank(b.level) || a.name.localeCompare(b.name));
    if (!cards.length) return '';
    return `<section class="enh-group" style="--class-colour:${esc(cls.colour)}">
      <h4>${classTile(cls)} ${esc(cls.name)} <span class="muted">· ${cards.length} card${cards.length === 1 ? '' : 's'}</span></h4>
      <ul>${cards.map((c) => `<li>
        <button class="linkish" data-action="zoom" data-key="${esc(c.key)}"><strong>${esc(c.level)} · ${esc(c.name)}</strong></button>
        <span class="enh-list">${enh.byCard[c.key].map((e) =>
          `<span class="enh-pill">${enhIconHtml(e)} ${e.half ? `${esc(titleCase(e.half))}: ` : ''}${esc(e.label)}</span>`).join('')}</span>
      </li>`).join('')}</ul>
    </section>`;
  }).join('');
  const total = Object.keys(enh.byCard).length;
  openModal(`
    <h3>✦ Enhancements <span class="muted" style="font-weight:400">· ${total} card${total === 1 ? '' : 's'}${enh.updated ? ` · updated ${esc(enh.updated)}` : ''}</span></h3>
    ${groups || '<p class="muted">No enhancements yet.</p>'}
    ${enh.unmatched.length ? `<p class="banner bad" style="margin:0">Not matched to a card: ${enh.unmatched.map(esc).join(', ')}</p>` : ''}
    <div class="row" style="justify-content:flex-end"><button class="btn" data-action="close">Close</button></div>`, true);
}

/* ------------------------------ data ------------------------------- */

const db = {
  classes: [], // [{id, game, gameLabel, name, altName, colour, icon, cards: []}]
  byClass: {}, // id -> class
  cards: {},   // key -> card
};

async function fetchJson(path) {
  const res = await fetch(DATA_BASE + path, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

async function downloadData() {
  const out = [];
  for (const src of SOURCES) {
    const [chars, cards] = await Promise.all([fetchJson(src.chars), fetchJson(src.cards)]);
    out.push({ game: src.game, label: src.label, chars, cards });
  }
  return out;
}

async function loadData(force = false) {
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(DATA_KEY)); } catch { /* ignore */ }

  let payload = cached && cached.payload;
  const fresh = cached && Date.now() - cached.ts < DATA_MAX_AGE;

  if (force || !fresh) {
    try {
      payload = await downloadData();
      localStorage.setItem(DATA_KEY, JSON.stringify({ ts: Date.now(), payload }));
    } catch (err) {
      if (!payload) throw err;
      console.warn('Using cached card data:', err);
      toast('Offline: using saved card data');
    }
  }
  buildDb(payload);
}

function buildDb(payload) {
  db.classes = [];
  db.byClass = {};
  db.cards = {};

  for (const src of payload) {
    for (const c of src.chars) {
      const cls = {
        id: c.id,
        game: src.game,
        gameLabel: src.label,
        name: prettyClassName(c.name),
        altName: c.altName || '',
        colour: c.colour || '#2a4a6e',
        icon: `${IMG_BASE}icons/characters/${src.game}/${c.id}.png`,
        cards: [],
      };
      db.classes.push(cls);
      db.byClass[cls.id] = cls;
    }
    for (const raw of src.cards) {
      const level = String(raw.level).trim();
      if (level === '-' || !raw.image) continue; // card backs
      const classId = raw.image.split('/')[2];
      const cls = db.byClass[classId];
      if (!cls) continue;
      const initiative = String(raw.initiative).trim();
      const card = {
        key: raw.image,
        classId,
        name: titleCase(raw.name.trim()),
        level,
        initiative,
        initNum: Number(initiative) || 0,
        img: IMG_BASE + raw.image,
      };
      cls.cards.push(card);
      db.cards[card.key] = card;
    }
  }
}

function defaultHandSize(classId) {
  const cls = db.byClass[classId];
  if (!cls) return 10;
  return cls.cards.filter((c) => c.level === '1').length || 10;
}

/* ------------------------------ state ------------------------------ */

let store = loadStore();

function loadStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STATE_KEY));
    if (parsed && parsed.chars) return parsed;
  } catch { /* ignore */ }
  return { chars: {}, order: [] };
}

function save() {
  localStorage.setItem(STATE_KEY, JSON.stringify(store));
}

function emptyZones() {
  return { hand: [], played: [], active: [], discard: [], lost: [] };
}

function newCharacter(classId, name, level) {
  const id = uid();
  store.chars[id] = {
    id,
    classId,
    name: name || db.byClass[classId].name,
    level,
    handSize: defaultHandSize(classId),
    deck: [],
    sort: 'level',
    inScenario: false,
    zones: emptyZones(),
    selected: [],
    leader: null,
    round: 1,
    history: [],
  };
  store.order.unshift(id);
  save();
  return id;
}

function deleteCharacter(id) {
  delete store.chars[id];
  store.order = store.order.filter((x) => x !== id);
  save();
}

function snapshot(ch) {
  return JSON.stringify({ zones: ch.zones, selected: ch.selected, leader: ch.leader, round: ch.round, tokens: ch.tokens || {} });
}

/** Record undo history, apply a mutation, then save and re-render. */
function mutate(ch, fn) {
  const before = snapshot(ch);
  fn(ch);
  if (snapshot(ch) !== before) {
    ch.history.push(before);
    if (ch.history.length > HISTORY_LIMIT) ch.history.shift();
  }
  save();
  render();
}

function undo(ch) {
  const prev = ch.history.pop();
  if (!prev) return;
  Object.assign(ch, JSON.parse(prev));
  save();
  render();
  toast('Undone');
}

function zoneOf(ch, key) {
  return ZONES.find((z) => ch.zones[z].includes(key)) || null;
}

function moveCard(ch, key, to) {
  for (const z of ZONES) ch.zones[z] = ch.zones[z].filter((k) => k !== key);
  ch.zones[to].push(key);
  ch.selected = ch.selected.filter((k) => k !== key);
  if (ch.leader === key && to !== 'played') ch.leader = ch.zones.played[0] || null;
  if (to === 'played' && !ch.leader) ch.leader = key;
  ch.tokens = ch.tokens || {};
  if (to === 'active' && slotTracks(key)) ch.tokens[key] = { t: 0, s: 0 };
  else if (to !== 'active') delete ch.tokens[key];
}

/* ---------------------------- use slots ---------------------------- */

// slots.json lists the use-slot circles on each card (detected from the
// card art): tracks of [x, y] centres as fractions of the card size.
const slotData = { r: 0.072, cards: {} };

async function loadSlots() {
  try {
    const res = await fetch('slots.json?v=1');
    if (res.ok) Object.assign(slotData, await res.json());
  } catch (err) {
    console.warn('No slot data:', err);
  }
}

function slotTracks(key) {
  const t = slotData.cards[key];
  return t && t.length ? t : null;
}

function tokenOf(ch, key) {
  const tracks = slotTracks(key);
  if (!tracks) return null;
  ch.tokens = ch.tokens || {};
  const tok = ch.tokens[key] || { t: 0, s: 0 };
  const t = Math.min(tok.t, tracks.length - 1);
  const s = Math.min(tok.s, tracks[t].length - 1);
  return { t, s, track: tracks[t], tracks };
}

function stepToken(ch, key, dir) {
  const tok = tokenOf(ch, key);
  if (!tok) return;
  const next = tok.s + dir;
  if (next < 0) return;
  if (next >= tok.track.length) {
    toast('Last slot used. Move the card when its effect ends.');
    return;
  }
  mutate(ch, (c) => { c.tokens[key] = { t: tok.t, s: next }; });
}

function tokenHtml(ch, card) {
  const tok = tokenOf(ch, card.key);
  if (!tok) return '';
  const [x, y] = tok.track[tok.s];
  const cls = db.byClass[card.classId];
  const d = slotData.r * 2 * 100;
  const k = esc(card.key);
  const switchBtn = tok.tracks.length > 1
    ? `<button class="slot-switch" data-action="token-track" data-key="${k}" title="Use the ${tok.t === 0 ? 'bottom' : 'top'} track">${tok.t === 0 ? '▼' : '▲'}</button>`
    : '';
  const counter = `<span class="slot-count">Slot ${tok.s + 1} / ${tok.track.length}${switchBtn}</span>`;
  return `<span class="slot-token" style="left:${x * 100}%;top:${y * 100}%;width:${d}%;--class-colour:${esc(cls ? cls.colour : '#7fd1ff')}">
      ${cls ? `<img src="${esc(cls.icon)}" alt="" draggable="false">` : ''}
    </span>
    <button class="slot-step prev" data-action="token-prev" data-key="${k}" aria-label="Move token back" ${tok.s === 0 ? 'disabled' : ''}><span>‹</span></button>
    <button class="slot-step next" data-action="token-next" data-key="${k}" aria-label="Move token forward"><span>›</span></button>
    ${counter}`;
}

/** Move a card; if it was the last card in play, the turn ends. */
function moveAndMaybeEndTurn(ch, key, to) {
  const wasPlayed = zoneOf(ch, key) === 'played';
  moveCard(ch, key, to);
  if (wasPlayed && to !== 'played' && ch.zones.played.length === 0) {
    ch.round += 1;
    ch.leader = null;
    toast(`Round ${ch.round}`);
  }
}

function startScenario(ch) {
  ch.inScenario = true;
  ch.zones = emptyZones();
  ch.zones.hand = ch.deck.filter((k) => db.cards[k]);
  ch.selected = [];
  ch.leader = null;
  ch.round = 1;
  ch.history = [];
  save();
}

function isExhausted(ch) {
  const z = ch.zones;
  return ch.inScenario && z.played.length === 0 && z.hand.length < 2 && z.discard.length < 2;
}

function sortedCards(keys, sort) {
  const cards = keys.map((k) => db.cards[k]).filter(Boolean);
  const byName = (a, b) => a.name.localeCompare(b.name);
  const cmp = {
    level: (a, b) => levelRank(a.level) - levelRank(b.level) || byName(a, b),
    initiative: (a, b) => a.initNum - b.initNum || byName(a, b),
    name: byName,
  }[sort] || byName;
  return cards.sort(cmp);
}

/* ------------------------------ routing ---------------------------- */

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'new') return { name: 'new' };
  if (parts[0] === 'c' && store.chars[parts[1]]) {
    return { name: 'char', id: parts[1], tab: parts[2] === 'deck' ? 'deck' : 'play' };
  }
  return { name: 'home' };
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

/* ----------------------------- rendering --------------------------- */

const ui = { newClass: null };

function render() {
  const r = route();
  $('#topbar-extra').innerHTML = '';
  if (r.name === 'new') renderNew();
  else if (r.name === 'char') renderChar(store.chars[r.id], r.tab);
  else renderHome();
}

function classTile(cls) {
  return `<img src="${esc(cls.icon)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`;
}

function renderHome() {
  const chars = store.order.map((id) => store.chars[id]).filter(Boolean);
  const list = chars.length
    ? `<div class="char-list">${chars.map((ch) => {
        const cls = db.byClass[ch.classId];
        if (!cls) return '';
        const status = ch.inScenario
          ? `In scenario · round ${ch.round} · ${ch.zones.hand.length} in hand`
          : `${ch.deck.length}/${ch.handSize} cards chosen`;
        return `<button class="char-tile" style="--class-colour:${esc(cls.colour)}" data-action="open" data-id="${ch.id}">
          ${classTile(cls)}
          <span>
            <div class="name">${esc(ch.name)}</div>
            <div class="sub">${esc(cls.name)} · Level ${ch.level}</div>
            <div class="sub">${esc(status)}</div>
          </span>
        </button>`;
      }).join('')}</div>`
    : `<p class="empty">No characters yet. Add one to start building a hand.</p>`;

  $('#app').innerHTML = `
    <div class="toolbar">
      <h2 style="margin:0">Characters</h2>
      <span class="spacer"></span>
      <button class="btn primary" data-action="new">+ New character</button>
    </div>
    ${list}
    <p class="muted" style="margin-top:32px;font-size:13px">
      Card data and art from <a href="https://gloomhavencards.com" target="_blank" rel="noopener" style="color:var(--ice)">gloomhavencards.com</a>.
      Your characters are saved in this browser only.
      <button class="btn small ghost" data-action="refresh-data">Refresh card data</button>
    </p>`;
}

function renderNew() {
  const groups = SOURCES.map((src) => {
    const classes = db.classes.filter((c) => c.game === src.game);
    return `<h2>${esc(src.label)}</h2>
      <div class="class-grid">${classes.map((cls) => `
        <button class="class-pick ${ui.newClass === cls.id ? 'selected' : ''}" data-action="pick-class" data-id="${cls.id}">
          ${classTile(cls)}
          <span>${esc(cls.name)}</span>
          ${cls.altName ? `<span class="alt">${esc(cls.altName)}</span>` : ''}
        </button>`).join('')}
      </div>`;
  }).join('');

  const chosen = ui.newClass && db.byClass[ui.newClass];
  $('#app').innerHTML = `
    <div class="toolbar">
      <button class="btn" data-action="home">← Back</button>
      <h2 style="margin:0">New character</h2>
    </div>
    ${groups}
    <form class="form" id="new-form">
      <label>Character name
        <input type="text" name="name" maxlength="40" placeholder="${esc(chosen ? chosen.name : 'Pick a class above')}">
      </label>
      <label>Level
        <select name="level">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option>${n}</option>`).join('')}</select>
      </label>
      <button class="btn primary" type="submit" ${chosen ? '' : 'disabled'}>
        ${chosen ? `Create ${esc(chosen.name)}` : 'Pick a class'}
      </button>
    </form>`;
}

function cardHtml(card, opts = {}) {
  const classes = ['card'];
  if (opts.selected) classes.push('selected');
  if (opts.dim) classes.push('dim');
  const badge = opts.badge ? `<span class="badge">${esc(opts.badge)}</span>` : '';
  const actions = opts.actions
    ? `<div class="card-actions">${opts.actions.map((a) =>
        `<button class="btn ${a.cls || ''}" data-action="${a.action}" data-key="${esc(card.key)}"${a.extra || ''}>${esc(a.label)}</button>`
      ).join('')}</div>`
    : '';
  return `<div class="${classes.join(' ')}" data-card="${esc(card.key)}">
    <div class="art-wrap">
      <button class="art" style="border:0;padding:0" data-action="${opts.tapAction || 'zoom'}" data-key="${esc(card.key)}" aria-label="${esc(card.name)}">
        <img src="${esc(card.img)}" alt="${esc(card.name)}" loading="lazy" draggable="false">
        ${enhancementChips(card)}
      </button>
      ${opts.token || ''}
    </div>
    <button class="zoom" data-action="zoom" data-key="${esc(card.key)}" aria-label="Zoom">🔍</button>
    ${badge}
    <div class="label">
      <span class="lvl">${esc(card.level)}</span>
      <span class="nm">${esc(card.name)}</span>
      <span class="ini">${esc(card.initiative)}</span>
    </div>
    ${actions}
  </div>`;
}

function sortControl(ch) {
  return `<label class="muted" style="font-size:13px">Sort
    <select data-change="sort">
      ${['level', 'initiative', 'name'].map((s) =>
        `<option value="${s}" ${ch.sort === s ? 'selected' : ''}>${titleCase(s)}</option>`).join('')}
    </select></label>`;
}

function renderChar(ch, tab) {
  const cls = db.byClass[ch.classId];
  if (!cls) {
    $('#app').innerHTML = `<p class="empty">This class is no longer in the card data.</p>`;
    return;
  }
  if (ch.inScenario) {
    $('#topbar-extra').innerHTML = `<span class="stat">Round ${ch.round}</span>`;
  }

  const head = `
    <div class="char-head" style="--class-colour:${esc(cls.colour)}">
      ${classTile(cls)}
      <div class="title">
        <div class="name">${esc(ch.name)}</div>
        <div class="muted">${esc(cls.name)} · ${esc(cls.gameLabel)}</div>
      </div>
      <label class="muted" style="font-size:13px">Level
        <select data-change="level">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) =>
          `<option ${ch.level === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
      </label>
      <label class="muted" style="font-size:13px">Hand size
        <input type="number" min="1" max="20" value="${ch.handSize}" data-change="handSize" style="width:64px">
      </label>
      <button class="btn small ghost" data-action="rename">Rename</button>
      <button class="btn small ghost danger" data-action="delete">Delete</button>
    </div>
    <nav class="tabs">
      <button class="tab ${tab === 'deck' ? 'active' : ''}" data-action="tab" data-tab="deck">Choose hand (${ch.deck.length}/${ch.handSize})</button>
      <button class="tab ${tab === 'play' ? 'active' : ''}" data-action="tab" data-tab="play">Play</button>
    </nav>`;

  $('#app').innerHTML = head + (tab === 'deck' ? deckView(ch, cls) : playView(ch));
}

function deckView(ch, cls) {
  const eligible = cls.cards.filter((c) =>
    c.level === 'X' || c.level === 'M' || Number(c.level) <= ch.level);
  const hidden = cls.cards.length - eligible.length;
  const full = ch.deck.length >= ch.handSize;
  const sorted = sortedCards(eligible.map((c) => c.key), ch.sort);

  const countCls = ch.deck.length === ch.handSize ? 'ok' : ch.deck.length > ch.handSize ? 'bad' : 'warn';

  return `
    <div class="toolbar">
      <span class="stat ${countCls}">${ch.deck.length} / ${ch.handSize} chosen</span>
      <span class="spacer"></span>
      ${hailControl(ch)}
      ${sortControl(ch)}
      <button class="btn small" data-action="clear-deck" ${ch.deck.length ? '' : 'disabled'}>Clear</button>
    </div>
    <p class="muted" style="font-size:13px;margin:0 0 12px">
      Tap a card to add it to your hand or remove it. Showing levels 1, X and up to level ${ch.level}${hidden ? ` (${hidden} higher-level cards hidden)` : ''}.
      ${ch.inScenario ? '<br><strong style="color:var(--warn)">A scenario is in progress. Changes apply when you start the next scenario.</strong>' : ''}
    </p>
    <div class="cards">
      ${sorted.map((card) => {
        const inDeck = ch.deck.includes(card.key);
        return cardHtml(card, {
          selected: inDeck,
          dim: !inDeck && full,
          badge: inDeck ? '✓ In hand' : '',
          tapAction: 'toggle-deck',
        });
      }).join('')}
    </div>
    <div class="actionbar">
      <button class="btn primary" data-action="start" ${ch.deck.length ? '' : 'disabled'}>
        ${ch.inScenario ? 'Restart scenario with this hand' : 'Start scenario'}
      </button>
    </div>`;
}

function zoneSection(ch, zone, title, opts = {}) {
  const keys = ch.zones[zone];
  const cards = sortedCards(keys, opts.keepOrder ? null : ch.sort);
  const ordered = opts.keepOrder ? keys.map((k) => db.cards[k]).filter(Boolean) : cards;
  return `
    <h2>${esc(title)} <span class="count">${keys.length}</span>${opts.headerExtra || ''}</h2>
    <div class="zone ${opts.zoneCls || ''}" data-zone="${zone}">
      ${ordered.length
        ? `<div class="cards ${opts.compact ? 'compact' : ''}">${ordered.map((card) => cardHtml(card, opts.cardOpts ? opts.cardOpts(card) : {})).join('')}</div>`
        : `<p class="empty">${esc(opts.emptyText || 'No cards')}</p>`}
    </div>`;
}

function playView(ch) {
  if (!ch.inScenario) {
    return `
      <div class="banner info">
        Choose your ${ch.handSize} cards on the <strong>Choose hand</strong> tab, then start the scenario.
      </div>
      <div class="row">
        <button class="btn" data-action="tab" data-tab="deck">Choose hand</button>
        <button class="btn primary" data-action="start" ${ch.deck.length ? '' : 'disabled'}>Start scenario (${ch.deck.length} cards)</button>
      </div>`;
  }

  const z = ch.zones;
  const turnInProgress = z.played.length > 0;
  const leader = ch.leader && db.cards[ch.leader];

  let out = `<div class="toolbar">
      <span class="stat">${z.hand.length} hand</span>
      <span class="stat">${z.discard.length} discard</span>
      <span class="stat">${z.lost.length} lost</span>
      ${z.active.length ? `<span class="stat">${z.active.length} active</span>` : ''}
      <span class="spacer"></span>
      ${hailControl(ch)}
      ${sortControl(ch)}
    </div>
    <p class="muted hint">Missed something? Drag any card to Active, Hand, Discard or Lost.
      On a phone, press and hold a card, then drag.</p>`;

  if (isExhausted(ch)) {
    out += `<div class="banner bad"><strong>Exhausted.</strong> You can't play two cards and can't rest.</div>`;
  }

  out += zoneSection(ch, 'active', 'Active', {
    emptyText: 'No active cards. Drag a card here to make it active.',
    cardOpts: (card) => ({
      token: tokenHtml(ch, card),
      actions: [
        { label: 'Discard', action: 'move', extra: ' data-to="discard"' },
        { label: 'Lost', action: 'move', extra: ' data-to="lost"', cls: 'danger' },
      ],
    }),
  });

  if (turnInProgress) {
    out += zoneSection(ch, 'played', 'In play', {
      keepOrder: true,
      zoneCls: 'played-zone',
      headerExtra: leader ? ` <span class="stat ok">Initiative ${esc(leader.initiative)}</span>` : '',
      cardOpts: (card) => ({
        selected: card.key === ch.leader,
        badge: card.key === ch.leader ? `Leads · ${card.initiative}` : '',
        tapAction: 'lead',
        actions: [
          { label: 'Discard', action: 'resolve', extra: ' data-to="discard"' },
          { label: 'Lost', action: 'resolve', extra: ' data-to="lost"', cls: 'danger' },
          { label: 'Active', action: 'resolve', extra: ' data-to="active"' },
        ],
      }),
    });
    out += `<p class="muted" style="font-size:13px;margin:6px 0 0">Tap a played card to make it the leading card for initiative. Move each card when you're done with it.</p>`;
  }

  const selCount = ch.selected.length;
  out += zoneSection(ch, 'hand', 'Hand', {
    emptyText: 'Your hand is empty',
    headerExtra: !turnInProgress && z.hand.length
      ? ` <span class="count">· tap two cards to play</span>`
      : '',
    cardOpts: (card) => {
      const idx = ch.selected.indexOf(card.key);
      return {
        selected: idx >= 0,
        badge: idx >= 0 ? (idx === 0 ? `Lead · ${card.initiative}` : '2nd') : '',
        tapAction: turnInProgress ? 'zoom' : 'select',
      };
    },
  });

  out += zoneSection(ch, 'discard', 'Discard', { compact: true, emptyText: 'No discarded cards' });
  out += zoneSection(ch, 'lost', 'Lost', { compact: true, emptyText: 'No lost cards' });

  const canPlay = !turnInProgress && selCount === 2;
  const canRest = !turnInProgress && z.discard.length >= 2;
  out += `
    <div class="actionbar">
      ${turnInProgress
        ? `<span class="info">Move each played card to finish your turn</span>`
        : `<button class="btn primary" data-action="play" ${canPlay ? '' : 'disabled'}>
            ${selCount === 2 ? `Play · initiative ${esc(db.cards[ch.selected[0]].initiative)}` : `Play (${selCount}/2)`}
          </button>`}
      <button class="btn" data-action="short-rest" ${canRest ? '' : 'disabled'}>Short rest</button>
      <button class="btn" data-action="long-rest" ${canRest ? '' : 'disabled'}>Long rest</button>
      <button class="btn" data-action="undo" ${ch.history.length ? '' : 'disabled'}>Undo</button>
      <button class="btn ghost danger" data-action="end-scenario">End scenario</button>
    </div>`;

  return out;
}

/* ------------------------------ modals ----------------------------- */

function openModal(html, wide = false) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-body ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  m.hidden = false;
}

function closeModal() {
  const m = $('#modal');
  m.hidden = true;
  m.innerHTML = '';
}

function zoomCard(ch, key) {
  const card = db.cards[key];
  if (!card) return;
  const r = route();
  let actions = '';
  if (r.name === 'char' && r.tab === 'deck') {
    const inDeck = ch.deck.includes(key);
    actions = `<button class="btn primary" data-action="toggle-deck" data-key="${esc(key)}" data-close="1">
      ${inDeck ? 'Remove from hand' : 'Add to hand'}</button>`;
  } else if (r.name === 'char' && ch.inScenario) {
    const current = zoneOf(ch, key);
    actions = `<div class="muted" style="font-size:13px">Currently: <strong>${esc(ZONE_LABEL[current] || 'not in this scenario')}</strong>. Move to:</div>
      <div class="row">${['hand', 'active', 'discard', 'lost'].filter((z) => z !== current).map((z) =>
        `<button class="btn" data-action="move" data-to="${z}" data-key="${esc(key)}" data-close="1">${ZONE_LABEL[z]}</button>`).join('')}</div>`;
  }
  openModal(`
    <h3>${esc(card.level)} · ${esc(card.name)} <span class="muted" style="font-weight:400">· initiative ${esc(card.initiative)}</span></h3>
    <img class="big" src="${esc(card.img)}" alt="${esc(card.name)}">
    ${enh.byCard[key] ? `<div class="enh-list">${enh.byCard[key].map((e) =>
      `<span class="enh-pill">${enhIconHtml(e)} ${e.half ? `${esc(titleCase(e.half))}: ` : ''}${esc(e.label)}</span>`).join('')}</div>` : ''}
    ${actions}
    <div class="row" style="justify-content:flex-end"><button class="btn" data-action="close">Close</button></div>`);
}

function shortRest(ch, rerolled = false, exclude = null) {
  let pool = ch.zones.discard.filter((k) => k !== exclude);
  if (!pool.length) pool = ch.zones.discard;
  const key = pool[Math.floor(Math.random() * pool.length)];
  const card = db.cards[key];
  openModal(`
    <h3>Short rest</h3>
    <p class="muted" style="margin:0">This card is randomly lost. All other discarded cards return to your hand.</p>
    <img class="big" src="${esc(card.img)}" alt="${esc(card.name)}">
    <div><strong>${esc(card.level)} · ${esc(card.name)}</strong></div>
    <div class="row">
      <button class="btn primary" data-action="short-rest-confirm" data-key="${esc(key)}">Lose this card</button>
      ${rerolled ? '' : `<button class="btn" data-action="short-rest-reroll" data-key="${esc(key)}">Lose a different card (suffer 1 damage)</button>`}
      <button class="btn ghost" data-action="close">Cancel</button>
    </div>`);
}

function longRest(ch) {
  const cards = sortedCards(ch.zones.discard, ch.sort);
  openModal(`
    <h3>Long rest <span class="muted" style="font-weight:400">· initiative 99</span></h3>
    <p class="muted" style="margin:0">Pick one discarded card to lose. The rest return to your hand. Remember to heal 2 and refresh spent items.</p>
    <div class="cards compact">${cards.map((card) => cardHtml(card, { tapAction: 'long-rest-pick' })).join('')}</div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-action="close">Cancel</button></div>`, true);
}

function finishRest(ch, lostKey, endsTurn) {
  mutate(ch, (c) => {
    moveCard(c, lostKey, 'lost');
    c.zones.hand.push(...c.zones.discard);
    c.zones.discard = [];
    c.selected = [];
    if (endsTurn) c.round += 1;
  });
  closeModal();
  const card = db.cards[lostKey];
  toast(`Lost ${card ? card.name : 'a card'}${endsTurn ? ` · Round ${ch.round}` : ''}`);
}

/* ------------------------------ events ----------------------------- */

function currentChar() {
  const r = route();
  return r.name === 'char' ? store.chars[r.id] : null;
}

document.addEventListener('click', (e) => {
  const modal = $('#modal');
  if (e.target === modal) { closeModal(); return; }

  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const key = el.dataset.key;
  const ch = currentChar();
  const r = route();

  if (el.dataset.close) closeModal();

  switch (action) {
    case 'home': closeModal(); go('#/'); break;
    case 'new': ui.newClass = null; go('#/new'); break;
    case 'open': go(`#/c/${el.dataset.id}`); break;
    case 'close': closeModal(); break;
    case 'size-up': applyScale(cardScale + SCALE_STEP); break;
    case 'size-down': applyScale(cardScale - SCALE_STEP); break;
    case 'size-reset': applyScale(1); break;
    case 'enhancements': enhancementsModal(); break;
    case 'hail-all': setHailAll(el.dataset.on === '1'); break;
    case 'refresh-data':
      loadData(true).then(() => { render(); toast('Card data refreshed'); })
        .catch(() => toast('Could not reach the card data'));
      break;
    case 'pick-class': {
      ui.newClass = el.dataset.id;
      const form = $('#new-form');
      const keep = form ? { name: form.name.value, level: form.level.value } : null;
      renderNew();
      if (keep) { $('#new-form').name.value = keep.name; $('#new-form').level.value = keep.level; }
      $('#new-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
      break;
    }
    case 'tab': go(`#/c/${ch.id}/${el.dataset.tab}`); break;
    case 'rename': {
      const name = prompt('Character name', ch.name);
      if (name && name.trim()) { ch.name = name.trim(); save(); render(); }
      break;
    }
    case 'delete':
      if (confirm(`Delete ${ch.name}? This can't be undone.`)) { deleteCharacter(ch.id); go('#/'); }
      break;
    case 'zoom': zoomCard(ch, key); break;
    case 'toggle-deck': {
      if (ch.deck.includes(key)) {
        ch.deck = ch.deck.filter((k) => k !== key);
      } else if (ch.deck.length >= ch.handSize) {
        toast(`Hand is full (${ch.handSize}). Remove a card first.`);
        break;
      } else {
        ch.deck.push(key);
      }
      save();
      render();
      break;
    }
    case 'clear-deck':
      if (confirm('Remove all cards from your chosen hand?')) { ch.deck = []; save(); render(); }
      break;
    case 'start':
      if (ch.inScenario && !confirm('Restart the scenario? All cards return to your hand.')) break;
      if (ch.deck.length < ch.handSize &&
          !confirm(`You've chosen ${ch.deck.length} of ${ch.handSize} cards. Start anyway?`)) break;
      startScenario(ch);
      go(`#/c/${ch.id}/play`);
      break;
    case 'end-scenario':
      if (confirm('End the scenario? All cards return to your hand.')) {
        ch.inScenario = false;
        ch.zones = emptyZones();
        ch.selected = [];
        ch.leader = null;
        ch.history = [];
        save();
        render();
      }
      break;
    case 'select':
      mutate(ch, (c) => {
        if (c.selected.includes(key)) c.selected = c.selected.filter((k) => k !== key);
        else if (c.selected.length < 2) c.selected.push(key);
        else c.selected = [c.selected[0], key];
      });
      break;
    case 'play':
      mutate(ch, (c) => {
        const [first, second] = c.selected;
        moveCard(c, first, 'played');
        moveCard(c, second, 'played');
        c.leader = first;
        c.selected = [];
      });
      break;
    case 'token-prev': stepToken(ch, key, -1); break;
    case 'token-next': stepToken(ch, key, 1); break;
    case 'token-track': {
      const tok = tokenOf(ch, key);
      if (tok) mutate(ch, (c) => { c.tokens[key] = { t: (tok.t + 1) % tok.tracks.length, s: 0 }; });
      break;
    }
    case 'lead':
      mutate(ch, (c) => { c.leader = key; });
      break;
    case 'resolve':
    case 'move':
      mutate(ch, (c) => moveAndMaybeEndTurn(c, key, el.dataset.to));
      break;
    case 'undo': undo(ch); break;
    case 'short-rest': shortRest(ch); break;
    case 'short-rest-reroll': shortRest(ch, true, key); break;
    case 'short-rest-confirm': finishRest(ch, key, false); break;
    case 'long-rest': longRest(ch); break;
    case 'long-rest-pick': finishRest(ch, key, true); break;
    default: break;
  }
  if (r && action === 'tab') window.scrollTo(0, 0);
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (!el) return;
  const ch = currentChar();
  if (!ch) return;
  const field = el.dataset.change;
  if (field === 'sort') ch.sort = el.value;
  if (field === 'level') ch.level = Number(el.value);
  if (field === 'handSize') {
    const n = Math.max(1, Math.min(20, Number(el.value) || ch.handSize));
    ch.handSize = n;
  }
  save();
  render();
});

document.addEventListener('submit', (e) => {
  if (e.target.id !== 'new-form') return;
  e.preventDefault();
  if (!ui.newClass) return;
  const form = e.target;
  const id = newCharacter(ui.newClass, form.name.value.trim(), Number(form.level.value));
  go(`#/c/${id}/deck`);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
});

window.addEventListener('hashchange', () => { closeModal(); render(); });

/* --------------------------- drag and drop ------------------------- */

// Mouse: drag immediately. Touch: press and hold ~350ms, then drag, so
// normal swipes still scroll the page.
const DROP_ZONES = ['hand', 'active', 'discard', 'lost'];
const drag = { pending: null, active: null, suppressClick: false };

function dropZoneAt(x, y) {
  const el = document.elementFromPoint(x, y);
  const zone = el && el.closest('.zone[data-zone]');
  return zone && DROP_ZONES.includes(zone.dataset.zone) ? zone : null;
}

function startDrag() {
  const p = drag.pending;
  if (!p) return;
  clearTimeout(p.timer);
  const img = p.el.querySelector('img');
  const ghost = document.createElement('img');
  ghost.className = 'drag-ghost';
  ghost.src = img ? img.src : '';
  document.body.appendChild(ghost);
  document.body.classList.add('dragging');
  p.el.classList.add('drag-source');
  drag.active = { ...p, ghost, over: null };
  drag.pending = null;
  if (navigator.vibrate && p.touch) navigator.vibrate(15);
  moveDrag(p.x, p.y);
}

function moveDrag(x, y) {
  const a = drag.active;
  if (!a) return;
  a.ghost.style.left = `${x}px`;
  a.ghost.style.top = `${y}px`;
  const zone = dropZoneAt(x, y);
  if (zone !== a.over) {
    if (a.over) a.over.classList.remove('drop-target');
    if (zone) zone.classList.add('drop-target');
    a.over = zone;
  }
  // Scroll the page when dragging near the top or bottom edge.
  const edge = 70;
  if (y < edge) window.scrollBy(0, -12);
  else if (y > window.innerHeight - edge) window.scrollBy(0, 12);
}

function endDrag(drop) {
  const p = drag.pending;
  if (p) { clearTimeout(p.timer); drag.pending = null; }
  const a = drag.active;
  if (!a) return;
  drag.active = null;
  a.ghost.remove();
  document.body.classList.remove('dragging');
  document.querySelectorAll('.drop-target, .drag-source').forEach((el) =>
    el.classList.remove('drop-target', 'drag-source'));
  drag.suppressClick = true;
  setTimeout(() => { drag.suppressClick = false; }, 80);
  const ch = currentChar();
  if (!drop || !a.over || !ch) return;
  const to = a.over.dataset.zone;
  if (zoneOf(ch, a.key) === to) return;
  mutate(ch, (c) => moveAndMaybeEndTurn(c, a.key, to));
  const card = db.cards[a.key];
  toast(`${card ? card.name : 'Card'} → ${ZONE_LABEL[to]}`);
}

document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || drag.active) return;
  const r = route();
  if (r.name !== 'char' || r.tab !== 'play') return;
  if (e.target.closest('.card-actions, .zoom, .slot-step, .slot-switch')) return;
  const cardEl = e.target.closest('.card[data-card]');
  if (!cardEl || !cardEl.closest('.zone[data-zone]')) return;
  const touch = e.pointerType !== 'mouse';
  drag.pending = { key: cardEl.dataset.card, el: cardEl, x: e.clientX, y: e.clientY, touch, timer: null };
  if (touch) drag.pending.timer = setTimeout(startDrag, 350);
});

document.addEventListener('pointermove', (e) => {
  if (drag.active) { moveDrag(e.clientX, e.clientY); return; }
  const p = drag.pending;
  if (!p) return;
  const moved = Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8;
  if (!moved) return;
  if (p.touch) endDrag(false); // a swipe: let the page scroll
  else { p.x = e.clientX; p.y = e.clientY; startDrag(); }
});

document.addEventListener('pointerup', () => endDrag(true));
document.addEventListener('pointercancel', () => { if (!drag.active || !drag.active.touch) endDrag(false); });

// Touch drags: stop the page scrolling and track the finger directly.
document.addEventListener('touchmove', (e) => {
  if (!drag.active) return;
  e.preventDefault();
  const t = e.touches[0];
  if (t) moveDrag(t.clientX, t.clientY);
}, { passive: false });
document.addEventListener('touchend', () => { if (drag.active) endDrag(true); });
document.addEventListener('contextmenu', (e) => {
  if (drag.active || drag.pending) e.preventDefault();
});

// Swallow the click that follows a drop.
document.addEventListener('click', (e) => {
  if (drag.suppressClick) { e.stopPropagation(); e.preventDefault(); drag.suppressClick = false; }
}, true);

/* ------------------------------- boot ------------------------------ */

setHailAll(hailAll);
loadData()
  .then(() => Promise.all([loadEnhancements(), loadSlots(), loadEslots()]))
  .then(render)
  .catch((err) => {
    console.error(err);
    $('#app').innerHTML = `<p class="empty">Couldn't load card data. Check your connection and reload.<br><small>${esc(err.message)}</small></p>`;
  });
