// Wheel definitions and graph operations.
const PALETTES = {
  rainbow: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#a0c4ff', '#bdb2ff', '#ffc6ff'],
  pastel: ['#f2c4ce', '#f5e6cc', '#d4ebb3', '#b8f2e6', '#bad7f2', '#e8c5ff', '#ffdfba', '#ffffba'],
  bright: ['#ff0000', '#ff7f00', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#8b00ff', '#ff00ff'],
  sparkely: ['#FFD700', '#FFF8DC', '#FFFACD', '#FAFAD2', '#FFEFD5', '#FFE4B5', '#FFD700', '#EEE8AA'],
  shiny: ['#C0C0C0', '#E0E0E0', '#FFFFFF', '#A9A9A9', '#DCDCDC', '#F5F5F5', '#B0C4DE', '#E6E6FA'],
  normal: ['#3366CC', '#DC3912', '#FF9900', '#109618', '#990099', '#0099C6', '#DD4477', '#66AA00'],
  dark: ['#1A1A1A', '#2C3E50', '#8E44AD', '#27AE60', '#C0392B', '#D35400', '#7F8C8D', '#34495E'],
  light: ['#ECF0F1', '#BDC3C7', '#DFE6E9', '#74B9FF', '#81ECEC', '#55EFC4', '#FFEAA7', '#FAB1A0'],
};

PALETTES.festival = [
  '#ff7d72',
  '#ffb367',
  '#ffe071',
  '#70dfad',
  '#63d8e6',
  '#82adff',
  '#b198fa',
  '#f397c6',
];
const paletteNames = {
  festival: 'Festival',
  rainbow: 'Rainbow',
  pastel: 'Pastel',
  bright: 'Bright',
  sparkely: 'Sparkly',
  shiny: 'Shiny',
  normal: 'Normal',
  dark: 'Dark',
  light: 'Light',
};
const uid = () => 'w' + crypto.getRandomValues(new Uint32Array(3)).join('-');
const segment = (text) => ({ text, next: null });
const makeWheel = (name, labels, palette = 'festival', duration = 4) => ({
  id: uid(),
  name,
  palette,
  duration,
  items: labels.map(segment),
});
const byId = (wheels, id) => wheels.find((w) => w.id === id);
const colour = (w, i) => PALETTES[w.palette][i % PALETTES[w.palette].length];
const countLinks = (w) => w.items.filter((item) => item.next).length;

function examples() {
  const plans = makeWheel('Weekend plans', [
    'Movie night',
    'Dine out',
    'Hike',
    'Game night',
    'Takeaway',
    'Beach',
    'Cinema',
    'Picnic',
  ]);
  const films = makeWheel(
    'Movie genre',
    ['Comedy', 'Action', 'Drama', 'Horror', 'Sci-fi', 'Mystery'],
    'pastel',
    2.5,
  );
  const food = makeWheel(
    'Cuisine',
    ['Italian', 'Indian', 'Japanese', 'Mexican', 'Thai', 'Greek'],
    'rainbow',
    2.5,
  );
  const games = makeWheel(
    'Game type',
    ['Board games', 'Card games', 'Video games', 'Trivia'],
    'light',
    2.5,
  );
  const board = makeWheel(
    'Board games',
    ['Chess', 'Go', 'Backgammon', 'Checkers', 'Mancala'],
    'festival',
    2,
  );
  plans.items[0].next = plans.items[6].next = films.id;
  plans.items[1].next = plans.items[4].next = food.id;
  plans.items[3].next = games.id;
  games.items[0].next = board.id;
  return [plans, films, food, games, board];
}

// All ancestors are invalid targets. Iterative traversal also works for deep chains.
function ancestors(wheels, id) {
  const parents = new Map(wheels.map((w) => [w.id, new Set()]));
  for (const w of wheels) for (const s of w.items) if (s.next) parents.get(s.next).add(w.id);
  const blocked = new Set([id]);
  for (const current of blocked) for (const p of parents.get(current)) blocked.add(p);
  return blocked;
}
function unlinkWheel(wheels, id) {
  const rest = wheels.filter((w) => w.id !== id);
  for (const w of rest) for (const item of w.items) if (item.next === id) item.next = null;
  return rest;
}
function parseSet(data) {
  const invalid = (msg) => {
    throw Error(msg || 'Choose a WheelSpinner JSON backup.');
  };
  if (data?.version !== 1 || !Array.isArray(data.wheels)) invalid();
  const ids = new Set();
  const label = (s) => typeof s === 'string' && s.trim() && !/[\r\n]/.test(s);
  const wheels = data.wheels.map((w) => {
    if (
      typeof w?.id !== 'string' ||
      !/^w[\d-]{1,40}$/.test(w.id) ||
      ids.has(w.id) ||
      !label(w.name) ||
      !Object.hasOwn(PALETTES, w.palette) ||
      typeof w.palette !== 'string' ||
      !Number.isFinite(w.duration) ||
      w.duration < 1 ||
      w.duration > 10 ||
      !Number.isInteger(w.duration * 2) ||
      !Array.isArray(w.items) ||
      !w.items.length ||
      w.items.length > 1000
    )
      invalid('Invalid or duplicate wheel in this backup.');
    ids.add(w.id);
    const items = w.items.map((s) => {
      if (!label(s?.text) || !(s.next === null || typeof s.next === 'string'))
        invalid('Invalid segment in this backup.');
      return { text: s.text, next: s.next };
    });
    return { id: w.id, name: w.name, palette: w.palette, duration: w.duration, items };
  });
  // Topological check counts every link, including shared targets.
  const indegree = new Map(wheels.map((w) => [w.id, 0]));
  const lookup = new Map(wheels.map((w) => [w.id, w]));
  for (const w of wheels)
    for (const { next } of w.items) {
      if (next === null) continue;
      if (!ids.has(next)) invalid('A linked subwheel is missing.');
      indegree.set(next, indegree.get(next) + 1);
    }
  const queue = wheels.filter((w) => !indegree.get(w.id));
  for (const w of queue)
    for (const { next } of w.items)
      if (next) {
        indegree.set(next, indegree.get(next) - 1);
        if (!indegree.get(next)) queue.push(lookup.get(next));
      }
  if (queue.length !== wheels.length) invalid('This set contains a loop between wheels.');
  return wheels;
}

// Match unchanged labels in occurrence order. New or renamed bulk entries start unlinked.
function reconcile(old, labels) {
  const matches = new Map();
  for (const s of old) {
    if (!matches.has(s.text)) matches.set(s.text, []);
    matches.get(s.text).push(s);
  }
  return labels.map((text) => matches.get(text)?.shift() || segment(text));
}

// Each root gets an independent journey and drawing surface, even when two
// paths reach the same subwheel simultaneously.
async function journey(wheels, root, spin, land) {
  const visited = new Set(),
    steps = [];
  let w = root;
  while (w) {
    if (visited.has(w.id)) throw Error('Loop stopped.');
    visited.add(w.id);
    const index = await spin(w, steps);
    const item = w.items[index];
    steps.push({ name: w.name, text: item.text, color: colour(w, index) });
    const next = byId(wheels, item.next);
    await land(w, steps, next);
    w = next;
  }
  return steps;
}
