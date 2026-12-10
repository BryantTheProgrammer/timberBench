import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG, covered, emptyShelf, hasTool, normalizeShelf, toolGroups, toolsFor } from '../dist/tools-model.mjs';

test('an empty shelf has no owned tools or covered groups', () => {
  const shelf = emptyShelf();
  for (const plan of ['bed', 'table', 'bench']) {
    assert.ok(toolGroups(plan).length > 0);
    assert.equal(toolGroups(plan).filter(group => covered(group, shelf)).length, 0);
  }
  assert.ok(Object.keys(CATALOG).every(id => !hasTool(shelf, id)));
});

test('an alternative is covered only when every tool in the same option is owned', () => {
  const group = toolGroups('table').find(item => item.name === 'Cut parts to length');
  const shelf = emptyShelf();
  shelf.inventory.circular = { owned: true, location: '' };
  assert.equal(covered(group, shelf), false);
  shelf.inventory.guide = { owned: true, location: '' };
  assert.equal(covered(group, shelf), true);
  shelf.inventory.guide.owned = false;
  shelf.inventory.miter = { owned: true, location: '' };
  assert.equal(covered(group, shelf), true);
});

test('the canopy needs a level and platform-specific tools while rip groups depend on the plan', () => {
  assert.ok(toolsFor('bed').has('level'));
  assert.ok(!toolsFor('bed').has('table'));
  assert.ok(toolsFor('bench').has('table'));
  assert.ok(toolsFor('table').has('table'));
  assert.ok(!toolsFor('table', { rip: false }).has('table'));
  for (const plan of ['bed', 'table', 'bench']) assert.ok([...toolsFor(plan)].every(id => Object.hasOwn(CATALOG, id)));
});

test('saved inventory retains locations and valid custom tools', () => {
  const data = {
    inventory: { drill: { owned: true, location: '  Workbench  ' }, 'custom-123': { owned: true, location: 'Drawer' }, unknown: { owned: true } },
    custom: [{ id: 'custom-123', name: '  Flush trim saw ', category: 'cut' }, { id: 'unsafe', name: 'Invalid record', category: 'cut' }],
  };
  assert.deepEqual(normalizeShelf(data), {
    inventory: { drill: { owned: true, location: 'Workbench' }, 'custom-123': { owned: true, location: 'Drawer' } },
    custom: [{ id: 'custom-123', name: 'Flush trim saw', category: 'cut' }],
  });
  assert.deepEqual(normalizeShelf(null), emptyShelf());
});
