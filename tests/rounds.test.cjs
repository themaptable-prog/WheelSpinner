const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const source = ['wheels.js', 'share.js']
  .map((name) => fs.readFileSync(path.join(__dirname, '..', name), 'utf8'))
  .join('\n');
const {
  makeWheel,
  examples,
  drawResult,
  changeRule,
  onWheel,
  remaining,
  resetWheel,
  takeTurn,
  packSet,
  unpackSet,
  parseSet,
} = new Function(
  source +
    '\nreturn {makeWheel,examples,drawResult,changeRule,onWheel,remaining,resetWheel,takeTurn,packSet,unpackSet,parseSet}',
)();
const first = () => 0,
  noop = () => {};
test('existing sets and new wheels allow repeats by default', async () => {
  const w = makeWheel('Old', ['A', 'B']);
  delete w.rule;
  const [copy] = parseSet({ version: 1, wheels: [w] });
  assert.equal(copy.rule, 'allow');
  for (let i = 0; i < 3; i++) assert.equal(await drawResult(copy, noop, noop, first), 0);
  assert.equal(remaining(copy), 2);
});
test('repeated winner triggers one extra animation and cannot win', async () => {
  const w = makeWheel('Choices', ['A', 'B']);
  changeRule(w, 'retry');
  const seen = [];
  const spin = () =>
    drawResult(
      w,
      (_, i) => seen.push(i),
      (s) => seen.push('skip ' + s.text),
      first,
    );
  assert.equal(await spin(), 0);
  assert.equal(await spin(), 1);
  assert.equal(await spin(), null);
  assert.deepEqual(seen, [0, 0, 'skip A', 1]);
  assert.deepEqual(onWheel(w), [0, 1]);
  assert.equal(remaining(w), 0);
  changeRule(w, 'remove');
  assert.deepEqual(onWheel(w), []);
  resetWheel(w);
  assert.deepEqual(onWheel(w), [0, 1]);
});
test('removal, saving, and restoring preserve order, duplicate segments and links', async () => {
  const [root, child] = [makeWheel('Root', ['A', 'A', 'B']), makeWheel('Child', ['One'])];
  root.items[0].next = child.id;
  changeRule(root, 'remove');
  await drawResult(root, noop, noop, first);
  const [copy] = parseSet({ version: 1, wheels: [root, child] });
  assert.deepEqual(onWheel(copy), [1, 2]);
  assert.equal(await drawResult(copy, noop, noop, first), 1);
  resetWheel(copy);
  assert.deepEqual(
    copy.items.map((s) => s.text),
    ['A', 'A', 'B'],
  );
  assert.equal(copy.items[0].next, child.id);
});
test('two group paths and an exhausted third path share one finite pool', async () => {
  const w = makeWheel('Shared', ['A', 'B']);
  changeRule(w, 'remove');
  const play = () => takeTurn(w, () => drawResult(w, noop, noop, first), noop);
  assert.deepEqual(await Promise.all([play(), play(), play()]), [0, 1, null]);
});
test('link round-trip preserves Unicode, subwheels, rules, active wheel and optional progress', async () => {
  const wheels = examples();
  wheels[0].items[0].text = '🚀 日本語 + / #';
  changeRule(wheels[0], 'retry');
  wheels[0].items[0].used = true;
  const data = { wheels, active: wheels[1].id };
  for (const played of [true, false]) {
    const hash = await packSet(data, played);
    assert.match(hash, /^#wheels=1[gj]\.[a-zA-Z0-9_-]+$/);
    const out = await unpackSet(hash);
    const [root, film] = out.wheels;
    assert.equal(root.rule, 'retry');
    assert.equal(root.items[0].text, '🚀 日本語 + / #');
    assert.equal(!!root.items[0].used, played);
    assert.equal(root.items[0].next, film.id);
    assert.equal(root.items[6].next, film.id);
    assert.equal(out.active, film.id);
  }
  assert.equal(wheels[0].items[0].used, true);
});
test('bad fragments, cycles and invalid rules never load', async () => {
  const wheels = examples();
  const data = { wheels, active: wheels[0].id };
  await assert.rejects(unpackSet('#wheels=1g.bad'));
  const hash = await packSet(data);
  await assert.rejects(unpackSet(hash.slice(0, -4)));
  wheels[2].rule = 'unknown';
  await assert.rejects(unpackSet(await packSet(data)), /rule/);
  wheels[2].rule = 'retry';
  wheels[2].items[0].next = wheels[0].id;
  await assert.rejects(unpackSet(await packSet(data)), /loop/);
});
