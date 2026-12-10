import { DESIGNS } from './model.mjs';
import { CATALOG, CATEGORIES, hasTool, toolsFor, SHELF_KEY, readShelf, writeShelf, escapeHtml } from './tools-model.mjs';
import { toolArt, shelfIcon } from './tool-art.mjs';

const $ = id => document.getElementById(id);
const catalogNode = $('tool-catalog');
const dialog = $('tool-dialog');
const form = $('tool-form');
const params = new URLSearchParams(location.search);
let filter = 'all';
let plan = Object.hasOwn(DESIGNS, params.get('plan')) ? params.get('plan') : '';
let shelf = readShelf();
let editing = null;
let origin = null;

$('shelf-plan').innerHTML = '<option value="">All designs</option>' + Object.entries(DESIGNS).map(([id, design]) =>
  '<option value="' + id + '">' + design.name + '</option>').join('');
$('shelf-plan').value = plan;
$('tool-category').innerHTML = Object.entries(CATEGORIES).map(([id, label]) =>
  '<option value="' + id + '">' + label + '</option>').join('');

function listTools() {
  return [...Object.entries(CATALOG).map(([id, item]) => ({ id, ...item })), ...shelf.custom];
}

function toolCard(tool) {
  const { id, name, use } = tool;
  const owned = hasTool(shelf, id);
  const location = shelf.inventory[id]?.location;
  const custom = id.startsWith('custom-');
  return '<article class="tool-card card" id="tool-' + id + '">' +
    '<div class="tool-artboard" aria-hidden="true">' + toolArt(id) + '</div><div class="tool-card-content">' +
    '<h3>' + escapeHtml(name) + '</h3>' + (use ? '<p class="tool-purpose">' + escapeHtml(use) + '</p>' : '') +
    (owned ? '<p class="tool-location">' + (location ? 'Stored in ' + escapeHtml(location) : 'Storage location unset') + '</p>' : '') +
    '<div class="tool-card-actions"><button type="button" data-ownership="' + id + '" class="tool-toggle' + (owned ? ' on-shelf' : '') + '" aria-label="' +
    escapeHtml((owned ? 'Remove from shelf: ' : 'Add to shelf: ') + name) + '">' +
    (owned ? '<span aria-hidden="true">✓</span> On Shelf' : '<span aria-hidden="true">+</span> Add to Shelf') +
    '</button>' + (owned || custom ? '<button type="button" class="text-button tool-edit" data-edit="' + id + '" aria-label="Edit ' +
    escapeHtml(name) + '">' + (custom ? 'Edit' : 'Location') + '</button>' : '') + '</div></div></article>';
}

function render() {
  const allTools = listTools();
  const quantity = allTools.filter(item => hasTool(shelf, item.id)).length;
  $('owned-count').innerHTML = shelfIcon + '<span><strong>' + quantity + '</strong> on my shelf</span>';
  for (const button of $('shelf-filters').querySelectorAll('[data-filter]')) button.setAttribute('aria-pressed', String(button.dataset.filter === filter));

  const relevant = plan ? toolsFor(plan, { rip: params.get('plan') !== plan || params.get('rip') !== '0' }) : null;
  const visible = allTools.filter(item => (!relevant || relevant.has(item.id)) &&
    (filter === 'all' || hasTool(shelf, item.id) === (filter === 'owned')));
  const note = $('shelf-plan-note');
  note.hidden = !plan;
  note.innerHTML = plan ? 'Includes tool alternatives for this plan. <a href="./?plan=' + plan + '&amp;view=tools#results">View tool requirements</a>' : '';
  if (!visible.length) {
    catalogNode.innerHTML = '<div class="shelf-empty card"><h2>' + (filter === 'owned' ? 'Nothing on this shelf yet' : 'No tools match this filter') +
      '</h2><p>' + (filter === 'owned' ? 'Use Add to Shelf on a tool you own, or add one of your own.' : 'Browse all tools to see your options.') +
      '</p><button type="button" class="secondary-button" id="show-all-tools">Show all tools</button></div>';
    return;
  }
  catalogNode.innerHTML = Object.entries(CATEGORIES).map(([category, name]) => {
    const items = visible.filter(tool => tool.category === category);
    if (!items.length) return '';
    return '<section class="shelf-category"><h2>' + name + '</h2><div class="shelf-grid">' + items.map(toolCard).join('') + '</div></section>';
  }).join('');
}

function persist() {
  $('shelf-save').textContent = writeShelf(shelf)
    ? 'Your shelf is saved in this browser.'
    : 'Browser storage is unavailable. Shelf changes last for this visit.';
}

function focusFilter() {
  $('shelf-filters').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
}

function beginEdit(id, trigger) {
  editing = id;
  origin = trigger;
  const current = listTools().find(item => item.id === id);
  const custom = !id || id.startsWith('custom-');
  $('tool-dialog-title').textContent = id ? (custom ? 'Edit tool' : 'Storage location') : 'Add a custom tool';
  $('tool-dialog-note').textContent = id ? current.name : 'Add a tool to your shelf and choose where it belongs.';
  $('custom-name').hidden = !custom;
  $('custom-category').hidden = !custom;
  $('tool-name').disabled = !custom;
  $('tool-category').disabled = !custom;
  $('tool-name').value = current?.name ?? '';
  $('tool-name').setCustomValidity('');
  $('tool-category').value = current?.category ?? 'workholding';
  $('tool-location').value = shelf.inventory[id]?.location ?? '';
  $('delete-tool').hidden = !id || !custom;
  dialog.showModal();
  $(custom ? 'tool-name' : 'tool-location').focus();
}

$('shelf-filters').addEventListener('click', event => {
  const button = event.target.closest('[data-filter]');
  if (!button) return;
  filter = button.dataset.filter;
  render();
});

$('shelf-plan').addEventListener('change', event => {
  plan = event.target.value;
  render();
});

catalogNode.addEventListener('click', event => {
  const toggle = event.target.closest('[data-ownership]');
  const edit = event.target.closest('[data-edit]');
  if (toggle) {
    const id = toggle.dataset.ownership;
    const entry = shelf.inventory[id] ??= { owned: false, location: '' };
    entry.owned = !entry.owned;
    persist();
    render();
    const next = catalogNode.querySelector('[data-ownership="' + id + '"]');
    if (next) next.focus({ preventScroll: true });
    else focusFilter();
  } else if (edit) beginEdit(edit.dataset.edit, edit);
  else if (event.target.closest('#show-all-tools')) {
    filter = 'all';
    plan = '';
    $('shelf-plan').value = '';
    render();
    focusFilter();
  }
});

$('add-tool').addEventListener('click', event => beginEdit(null, event.currentTarget));
$('cancel-tool').addEventListener('click', () => dialog.close());
$('tool-name').addEventListener('input', event => event.target.setCustomValidity(''));
dialog.addEventListener('close', () => {
  if (origin?.isConnected) origin.focus({ preventScroll: true });
  else if (origin) $('add-tool').focus({ preventScroll: true });
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const id = editing ?? 'custom-' + crypto.randomUUID();
  if (id.startsWith('custom-')) {
    const input = $('tool-name');
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity('Enter a name for the tool.');
      input.reportValidity();
      return;
    }
    const existing = shelf.custom.find(item => item.id === id);
    const tool = { id, name, category: $('tool-category').value };
    if (existing) Object.assign(existing, tool);
    else {
      shelf.custom.push(tool);
      filter = 'owned';
      plan = '';
      $('shelf-plan').value = '';
    }
  }
  shelf.inventory[id] = { owned: !editing || hasTool(shelf, id), location: $('tool-location').value.trim() };
  persist();
  render();
  dialog.close();
  const edit = catalogNode.querySelector('[data-edit="' + id + '"]');
  if (edit) {
    origin = null;
    edit.focus();
  }
});

$('delete-tool').addEventListener('click', () => {
  const item = shelf.custom.find(tool => tool.id === editing);
  if (!item || !window.confirm('Delete "' + item.name + '" from your tool catalog?')) return;
  shelf.custom = shelf.custom.filter(tool => tool.id !== editing);
  delete shelf.inventory[editing];
  persist();
  render();
  dialog.close();
});

function syncShelf() {
  shelf = readShelf();
  render();
}
window.addEventListener('storage', event => { if (event.key === SHELF_KEY || event.key === null) syncShelf(); });
window.addEventListener('pageshow', event => { if (event.persisted) syncShelf(); });
render();
if (/^#tool-[a-z0-9-]+$/.test(location.hash)) {
  requestAnimationFrame(() => $(location.hash.slice(1))?.scrollIntoView({ block: 'start' }));
}
