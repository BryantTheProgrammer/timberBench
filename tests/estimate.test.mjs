import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS, MATTRESSES, STOCK, KERF, TRIM, calculate, defaults, pack } from '../dist/model.mjs';

test('queen dims, slat spacing, cut lengths and default estimate', () => {
  const estimate = calculate('bed', defaults('bed'));
  assert.deepEqual(estimate.plan.dims, [68, 88, 84]);
  assert.equal(estimate.plan.details.slatGap, 3);
  assert.equal(estimate.plan.parts.find(part => part.key === 'slats').qty, 12);
  assert.equal(estimate.plan.parts.find(part => part.key === 'side').length, 81);
  assert.equal(estimate.plan.parts.find(part => part.key === 'feet').length, 10.75);
  assert.deepEqual(estimate.lumber.map(item => item.qty), [4, 4, 5, 12, 2]);
  assert.equal(estimate.materials, 323.01);
  assert.equal(estimate.labor, 320);
  assert.equal(estimate.build, 643.01);
  assert.equal(estimate.sell, 919);
  assert.equal(estimate.profit, 275.99);
});

test('side table and bench size the aprons and edge boards correctly', () => {
  const table = calculate('table', defaults('table'));
  const [legs, long, short, top] = table.plan.parts;
  assert.deepEqual([legs.length, long.length, short.length, top.qty, top.rip], [22.25, 17, 13, 4, 3.5]);
  const bench = calculate('bench', defaults('bench'));
  const [benchLeg, benchLong, benchShort, seat] = bench.plan.parts;
  assert.deepEqual([benchLeg.qty, benchLeg.length, benchLong.qty, benchLong.length, benchShort.qty, benchShort.length, seat.rip],
    [6, 16.5, 4, 17.75, 3, 7, 5.25]);
});

test('kerf and end trim prevent purchasing an impossibly short board', () => {
  const nearExact = [{ name: 'Leg', qty: 2, length: 47.75 }];
  assert.equal(pack(nearExact, 96).boards.length, 2);
  assert.equal(pack([{ name: 'Leg', qty: 2, length: 47.625 }], 96).boards.length, 1);
  assert.equal(pack([{ name: 'Post', qty: 1, length: 95.5 }], 96).tooLong.name, 'Post');
  assert.equal(pack([{ name: 'Post', qty: 1, length: 95.375 }], 96).boards.length, 1);
});

test('whole packs, spares and labor are reflected in gross margin', () => {
  const state = defaults('table');
  state.hardware.apron = { packSize: 6, price: 1.25 };
  state.reserve = 25;
  state.extra = 4.23;
  state.rate = 18.5;
  state.hours = 2.5;
  state.margin = 40;
  const estimate = calculate('table', state);
  assert.equal(estimate.hardware.find(item => item.id === 'apron').packs, 3);
  assert.equal(estimate.hardware.find(item => item.id === 'apron').cost, 3.75);
  assert.equal(estimate.labor, 46.25);
  assert.equal(estimate.materials, 78.21);
  assert.equal(estimate.sell, 208);
  assert.ok(estimate.lumber.every(item => item.spares === 1));
  assert.ok(estimate.profit / estimate.sell >= .4);
  state.margin = 0;
  assert.equal(calculate('table', state).sell, 125);
});

test('price overrides belong to the selected stock length', () => {
  const state = defaults('bed');
  state.stock['4x4'] = { length: 10, prices: { 8: 12.25, 10: 17 } };
  assert.equal(calculate('bed', state).lumber[0].cost, 68);
  state.stock['4x4'].length = 8;
  assert.equal(calculate('bed', state).lumber[0].cost, 49);
  state.stock['4x4'].prices[8] = 0;
  assert.equal(calculate('bed', state).lumber[0].cost, 0);
});

test('bad inputs suppress affected totals and recover when fixed', () => {
  const state = defaults('bed');
  state.height = 108;
  assert.equal(calculate('bed', state).issues[0].key, 'stockLength:4x4');
  assert.equal(calculate('bed', state).sell, null);
  state.stock['4x4'] = { length: 10, prices: { 10: null } };
  assert.equal(calculate('bed', state).priceErrors[0].key, 'stockPrice:4x4');
  state.stock['4x4'].prices[10] = 20;
  state.hardware.rail = { packSize: 2.5 };
  assert.equal(calculate('bed', state).priceErrors[0].key, 'packSize:rail');
  state.hardware.rail.packSize = 2;
  assert.ok(calculate('bed', state).sell > 0);
  state.margin = 100;
  assert.equal(calculate('bed', state).sell, null);
  assert.ok(calculate('bed', state).materials > 0);
  state.width = null;
  assert.equal(calculate('bed', state).dimensionErrors[0].key, 'width');
});

test('all mattress presets and slat sizes produce usable estimated board layouts', () => {
  for (const [width, depth] of Object.values(MATTRESSES)) {
    for (const size of DESIGNS.bed.lumber.find(([role]) => role === 'slat')[2]) {
      for (const gap of [1, 2.5, 4]) {
        const state = { ...defaults('bed'), width, depth, gap };
        state.sizes.slat = size;
        const estimate = calculate('bed', state);
        const { slatN, slatGap, innerD } = estimate.plan.details;
        assert.ok(slatN > 0);
        assert.ok(slatGap >= 0 && slatGap <= gap + 1e-8);
        assert.ok(Math.abs((slatN + 1) * slatGap + slatN * STOCK[size].w - innerD) < 1e-8);
        for (const item of estimate.lumber) {
          for (const board of item.boards) {
            const used = board.cuts.reduce((sum, cut) => sum + cut.length + KERF, TRIM);
            assert.ok(used <= item.length * 12 + 1e-8);
          }
        }
      }
    }
  }
});
