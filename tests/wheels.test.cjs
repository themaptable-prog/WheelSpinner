// Run with Node.js 20+ using node --test tests/wheels.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '../wheels.js'), 'utf8');
const { examples, parseSet, unlinkWheel, ancestors, reconcile, journey, makeWheel } = new Function(
  code + '\nreturn {examples,parseSet,unlinkWheel,ancestors,reconcile,journey,makeWheel}',
)();

test('shared links and nested links round-trip', () => {
  const wheels = examples();
  const copy = parseSet(JSON.parse(JSON.stringify({ version: 1, wheels })));
  assert.deepEqual(copy, wheels);
  const [start, film, food, games, board] = copy;
  assert.equal(start.items[0].next, film.id);
  assert.equal(start.items[6].next, film.id);
  assert.deepEqual(ancestors(copy, board.id), new Set([start.id, games.id, board.id]));
  const rest = unlinkWheel(copy, food.id);
  assert.equal(start.items[1].next, null);
  assert.equal(start.items[4].next, null);
  assert.equal(rest.length, 4);
  assert.equal(start.items[0].next, film.id);
});
test('bulk edits preserve matching labels in order even with duplicates', () => {
  const old = [
    { text: 'a', next: 'w1' },
    { text: 'b', next: null },
    { text: 'a', next: 'w2' },
  ];
  const result = reconcile(old, ['a', 'a', 'c', 'b']);
  assert.deepEqual(
    result.map((s) => s.next),
    ['w1', 'w2', null, null],
  );
});
test('import rejects direct and indirect loops, invalid sizes and dangling links', () => {
  const wheels = examples(),
    parse = () => parseSet({ version: 1, wheels });
  const leaf = wheels.at(-1);
  leaf.items[0].next = wheels[0].id;
  assert.throws(parse, /loop/);
  leaf.items[0].next = leaf.id;
  assert.throws(parse, /loop/);
  leaf.items[0].next = 'w999';
  assert.throws(parse, /missing/);
  leaf.items = [];
  assert.throws(parse, /Invalid/);
  leaf.items = Array(1001).fill({ text: 'x', next: null });
  assert.throws(parse, /Invalid/);
});
test('a path stops on the first unlinked winning segment', async () => {
  const wheels = examples(),
    order = [];
  const result = await journey(
    wheels,
    wheels[0],
    async (w) => {
      order.push('spin ' + w.name);
      return 2;
    },
    async (w) => order.push('land ' + w.name),
  );
  assert.equal(result.length, 1);
  assert.deepEqual(order, ['spin Weekend plans', 'land Weekend plans']);
});
test('group paths can reach the same wheel and choose different outcomes', async () => {
  const wheels = examples();
  const events = [];
  const results = await Promise.all(
    [0, 1].map((i) =>
      journey(
        wheels,
        wheels[0],
        async (w, steps) => {
          if (!i) events.push('spin ' + w.name);
          return [3, 0, i][steps.length];
        },
        async (w) => {
          if (!i) events.push('land ' + w.name);
        },
      ),
    ),
  );
  assert.deepEqual(
    results.map((path) => path.at(-1).text),
    ['Chess', 'Go'],
  );
  assert.deepEqual(events, [
    'spin Weekend plans',
    'land Weekend plans',
    'spin Game type',
    'land Game type',
    'spin Board games',
    'land Board games',
  ]);
});
test('long paths finish without a depth cap and runtime loops are stopped', async () => {
  const wheels = Array.from({ length: 250 }, (_, i) => makeWheel(String(i), ['go']));
  for (let i = 1; i < wheels.length; i++) wheels[i - 1].items[0].next = wheels[i].id;
  parseSet({ version: 1, wheels });
  const run = () =>
    journey(
      wheels,
      wheels[0],
      () => 0,
      () => {},
    );
  assert.equal((await run()).length, 250);
  wheels.at(-1).items[0].next = wheels[0].id;
  await assert.rejects(run(), /Loop/);
});
