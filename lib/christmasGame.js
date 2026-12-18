// Poppin Christmas tree game: rules shared by the game page (live score) and
// the server (which re-scores every finished tree, so a score sent by a
// browser is never trusted). Pure JavaScript, no imports, safe on both sides.

// The one address the universal QR code points to. Always the live site, never
// NEXT_PUBLIC_SITE_URL, so a QR made on a laptop can't point at localhost.
export const CHRISTMAS_GAME_PATH = '/christmas-game';
export const CHRISTMAS_GAME_URL = `https://www.poppinflea.in${CHRISTMAS_GAME_PATH}`;

export const GAME_SECONDS = 60;
export const MAX_DECORATIONS = 60;
export const MAX_SWAGS_PER_KIND = 6;

// Scene coordinates (SVG viewBox). The tree is a triangle from the apex down
// to its base; gifts belong on the snow below it.
export const SCENE = { width: 360, height: 480 };
export const TREE = { apexX: 180, apexY: 52, baseY: 372, halfBase: 150 };
export const GROUND_Y = 365;

export const TREE_STYLES = [
  { id: 'classic', label: 'Classic' },
  { id: 'frosted', label: 'Frosted' },
  { id: 'poppin', label: 'Poppin teal' },
];

// Categories count towards variety; bauble colours count towards colour mix.
export const DECORATIONS = [
  { id: 'star', label: 'Star', cat: 'star', hint: 'Top it off' },
  { id: 'baubleRed', label: 'Red bauble', cat: 'bauble', color: 'red' },
  { id: 'baubleGold', label: 'Gold bauble', cat: 'bauble', color: 'gold' },
  { id: 'baubleTeal', label: 'Teal bauble', cat: 'bauble', color: 'teal' },
  { id: 'baubleYellow', label: 'Poppin bauble', cat: 'bauble', color: 'yellow' },
  { id: 'lights', label: 'Fairy lights', cat: 'lights', swag: true, hint: 'Tap a height' },
  { id: 'ribbon', label: 'Ribbon', cat: 'ribbon', swag: true, hint: 'Tap a height' },
  { id: 'candy', label: 'Candy cane', cat: 'candy' },
  { id: 'bell', label: 'Bell', cat: 'bell' },
  { id: 'bow', label: 'Bow', cat: 'bow' },
  { id: 'snowflake', label: 'Snowflake', cat: 'snowflake' },
  { id: 'gift', label: 'Gift', cat: 'gift', hint: 'Under the tree' },
];

export const DECORATION_BY_ID = Object.fromEntries(DECORATIONS.map((d) => [d.id, d]));
const CATEGORIES = [...new Set(DECORATIONS.map((d) => d.cat))];
const COLOURS = [...new Set(DECORATIONS.filter((d) => d.color).map((d) => d.color))];

export const POINTS = {
  perCategory: 55,
  perColour: 25,
  perZone: 25,
  starOnTop: 80,
  giftUnderTree: 40,
  giftPile: 30, // three or more gifts under the tree
  perDecoration: 4,
  decorationCap: 25,
};

export const MAX_SCORE =
  CATEGORIES.length * POINTS.perCategory +
  COLOURS.length * POINTS.perColour +
  6 * POINTS.perZone +
  POINTS.starOnTop +
  POINTS.giftUnderTree +
  POINTS.giftPile +
  POINTS.decorationCap * POINTS.perDecoration;

export const TITLES = [
  { min: 850, title: 'Poppin Superstar', line: 'A tree for the ages. Santa wants your number.' },
  { min: 600, title: 'Ornament Master', line: 'Balanced, bright and seriously festive.' },
  { min: 350, title: 'Festive Artist', line: 'Real holiday flair. A few more touches and you’re a master.' },
  { min: 0, title: 'Christmas Rookie', line: 'Every legend starts somewhere. Go again!' },
];

export function titleFor(score) {
  return TITLES.find((t) => score >= t.min) || TITLES[TITLES.length - 1];
}

// Half the tree's width at height y (0 above the apex or below the base).
export function treeHalfWidth(y) {
  if (y < TREE.apexY || y > TREE.baseY) return 0;
  return ((y - TREE.apexY) / (TREE.baseY - TREE.apexY)) * TREE.halfBase;
}

export function onTree(x, y, tolerance = 8) {
  if (y < TREE.apexY - tolerance || y > TREE.baseY + tolerance) return false;
  const yy = Math.min(Math.max(y, TREE.apexY), TREE.baseY);
  return Math.abs(x - TREE.apexX) <= treeHalfWidth(yy) + tolerance;
}

function tierOf(y) {
  const third = (TREE.baseY - TREE.apexY) / 3;
  if (y < TREE.apexY + third) return 0;
  if (y < TREE.apexY + 2 * third) return 1;
  return 2;
}

const round1 = (n) => Math.round(n * 10) / 10;

// Validates decorations sent by a browser. Returns a clean array, or null if
// anything is malformed (unknown kind, out of the scene, too many).
export function sanitizeDecorations(input) {
  if (!Array.isArray(input) || input.length > MAX_DECORATIONS) return null;
  const swags = {};
  const out = [];
  for (const d of input) {
    if (!d || typeof d !== 'object') return null;
    const def = DECORATION_BY_ID[d.k];
    const x = Number(d.x);
    const y = Number(d.y);
    if (!def || !Number.isFinite(x) || !Number.isFinite(y)) return null;
    if (x < 0 || x > SCENE.width || y < 0 || y > SCENE.height) return null;
    if (def.swag) {
      swags[def.id] = (swags[def.id] || 0) + 1;
      if (swags[def.id] > MAX_SWAGS_PER_KIND) return null;
    }
    out.push({ k: def.id, x: def.swag ? TREE.apexX : round1(x), y: round1(y) });
  }
  return out;
}

// Score a tree. Rewards variety, colour mix, spreading decorations over the
// whole tree, a star on top and gifts underneath; quantity is capped so
// spamming one ornament can't win.
export function scoreTree(decorations) {
  const list = Array.isArray(decorations) ? decorations : [];
  const cats = new Set();
  const colours = new Set();
  const zones = new Set();
  let starOnTop = false;
  let giftsUnder = 0;

  for (const d of list) {
    const def = DECORATION_BY_ID[d.k];
    if (!def) continue;
    cats.add(def.cat);
    if (def.color) colours.add(def.color);
    if (def.swag) {
      if (d.y >= TREE.apexY && d.y <= TREE.baseY) {
        zones.add(`${tierOf(d.y)}L`);
        zones.add(`${tierOf(d.y)}R`);
      }
    } else if (onTree(d.x, d.y)) {
      zones.add(`${tierOf(d.y)}${d.x < TREE.apexX ? 'L' : 'R'}`);
    }
    if (def.id === 'star' && Math.hypot(d.x - TREE.apexX, d.y - TREE.apexY) <= 34) starOnTop = true;
    if (def.id === 'gift' && d.y >= GROUND_Y) giftsUnder += 1;
  }

  const breakdown = {
    variety: cats.size * POINTS.perCategory,
    colours: colours.size * POINTS.perColour,
    coverage: zones.size * POINTS.perZone,
    star: starOnTop ? POINTS.starOnTop : 0,
    gifts: (giftsUnder ? POINTS.giftUnderTree : 0) + (giftsUnder >= 3 ? POINTS.giftPile : 0),
    count: Math.min(list.length, POINTS.decorationCap) * POINTS.perDecoration,
  };
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const t = titleFor(total);
  return {
    total,
    breakdown,
    title: t.title,
    line: t.line,
    stats: { categories: cats.size, totalCategories: CATEGORIES.length, colours: colours.size, zones: zones.size, starOnTop, giftsUnder, count: list.length },
  };
}

// Friendly tips for the result screen: what would have scored more.
export function tipsFor(result) {
  const s = result.stats;
  const tips = [];
  if (!s.starOnTop) tips.push('Put a star right on the tip of the tree');
  if (s.giftsUnder < 3) tips.push('Stack three gifts under the tree');
  if (s.categories < s.totalCategories) tips.push(`Try all ${s.totalCategories} kinds of decoration`);
  if (s.colours < COLOURS.length) tips.push('Mix every bauble colour');
  if (s.zones < 6) tips.push('Spread decorations over the whole tree');
  return tips.slice(0, 2);
}
