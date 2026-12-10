import { DESIGNS, STOCK, LENGTHS, MATTRESSES, defaults, geometry, calculate, stockSetting, hardwareSetting, inches, dollars, nominal } from './model.mjs';
import { draw } from './drawing.mjs';
import { CATALOG, covered, hasTool, readShelf, SHELF_KEY, toolGroups } from './tools-model.mjs';
import { shelfIcon } from './tool-art.mjs';

const iconPaths = {
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  tag: '<path d="M20 13.5 13.5 20a2 2 0 0 1-2.8 0L4 13.3V4h9.3l6.7 6.7a2 2 0 0 1 0 2.8Z"/><circle cx="8.5" cy="8.5" r="1"/>',
  list: '<rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2m-6 6h6m-6 4h6"/>',
};
const icon = (name, size = 18) => '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + iconPaths[name] + '</svg>';
const $ = id => document.getElementById(id);
const storeKey = 'timberbench-planner-v1';
const inputs = [['dimensions', 'Dimensions'], ['materials', 'Lumber & Prices'], ['pricing', 'Labor & Margin']];
const outputs = [['cuts', 'Cut List'], ['shopping', 'Shopping List'], ['hardware', 'Hardware'], ['tools', 'Tools']];
const dimensionsFor = ['Width', 'Depth', 'Height'];
let saved;
try { saved = JSON.parse(localStorage.getItem(storeKey)) || {}; } catch { saved = {}; }
const page = new URLSearchParams(location.search);
const linkedPlan = page.get('plan');
let selected = Object.hasOwn(DESIGNS, linkedPlan) ? linkedPlan : (Object.hasOwn(DESIGNS, saved.selected) ? saved.selected : 'bed');
const states = Object.fromEntries(Object.keys(DESIGNS).map(id => [id, restore(id, saved.states?.[id])]));
let settings = 'dimensions';
let results = page.get('view') === 'tools' ? 'tools' : 'cuts';
let view = 'iso';
let estimate;

function restore(id, previous) {
  const state = defaults(id);
  if (!previous || typeof previous !== 'object') return state;
  for (const key of [...DESIGNS[id].dims.map(([key]) => key), 'hours', 'rate', 'margin', 'extra', 'reserve']) {
    if (typeof previous[key] === 'number' || previous[key] === null) state[key] = previous[key];
  }
  if (id === 'bed' && (previous.mattress === 'Custom' || Object.hasOwn(MATTRESSES, previous.mattress))) state.mattress = previous.mattress;
  for (const [role, , options] of DESIGNS[id].lumber) {
    if (options.includes(previous.sizes?.[role])) state.sizes[role] = previous.sizes[role];
  }
  for (const size of Object.keys(STOCK)) {
    const setting = previous.stock?.[size];
    if (!setting) continue;
    state.stock[size] = {};
    if (LENGTHS.includes(setting.length)) state.stock[size].length = setting.length;
    const prices = {};
    if (typeof setting.price === 'number' || setting.price === null) prices[setting.length ?? 8] = setting.price;
    for (const length of LENGTHS) {
      const price = setting.prices?.[length];
      if (typeof price === 'number' || price === null) prices[length] = price;
    }
    state.stock[size].prices = prices;
  }
  for (const key of Object.keys(geometry(id, defaults(id)).hardware)) {
    const setting = previous.hardware?.[key];
    if (!setting) continue;
    state.hardware[key] = {};
    for (const field of ['price', 'packSize']) {
      if (typeof setting[field] === 'number' || setting[field] === null) state.hardware[key][field] = setting[field];
    }
  }
  for (const [key, token] of Object.entries(previous.checked ?? {})) {
    if (/^(wood|item):[a-z0-9]+$/.test(key) && typeof token === 'string') state.checked[key] = token;
  }
  return state;
}

function save() {
  try { localStorage.setItem(storeKey, JSON.stringify({ selected, states })); }
  catch { $('autosave').textContent = 'Browser storage is unavailable. Changes last for this visit.'; }
}

function field(key, title, value, unit = '', min = 0, max = 100000, step = 'any') {
  const input = '<input id="field-' + key + '" type="number" inputmode="' + (step === 1 ? 'numeric' : 'decimal') +
    '" data-field="' + key + '" value="' + (value ?? '') + '" min="' + min + '" max="' + max + '" step="' + step + '" required>';
  return '<div class="field" data-field-wrap="' + key + '"><label for="field-' + key + '">' + title + '</label><div class="input-unit">' +
    input + (unit ? '<span aria-hidden="true">' + unit + '</span>' : '') + '</div><span class="field-error" id="error-' + key + '" hidden></span></div>';
}

function select(key, title, options, value, help = '') {
  return '<div class="field" data-field-wrap="' + key + '"><label for="field-' + key + '">' + title + '</label><select id="field-' + key + '" data-field="' + key + '">' +
    options.map(([id, label]) => '<option value="' + id + '"' + (id === value ? ' selected' : '') + '>' + label + '</option>').join('') +
    '</select>' + (help ? '<div class="help">' + help + '</div>' : '') + '<span class="field-error" id="error-' + key + '" hidden></span></div>';
}

function group(title, description, content) {
  return '<section class="input-group"><div class="input-heading"><h3>' + title + '</h3>' + (description ? '<p>' + description + '</p>' : '') + '</div>' + content + '</section>';
}

function drawTabs(node, tabList, active, panel) {
  node.innerHTML = tabList.map(([id, title]) => '<button type="button" id="tab-' + id + '" role="tab" aria-controls="' + panel +
    '" aria-selected="' + (id === active) + '" tabindex="' + (id === active ? 0 : -1) + '" data-tab="' + id + '">' +
    title + '</button>').join('');
  $(panel).setAttribute('aria-labelledby', 'tab-' + active);
}

function renderProjects() {
  $('projects').innerHTML = Object.entries(DESIGNS).map(([id, design]) => '<button type="button" class="project-choice" data-project="' + id +
    '" aria-pressed="' + (selected === id) + '"><span class="thumbnail"><canvas data-thumbnail="' + id + '" aria-hidden="true"></canvas></span><span class="project-label"><strong>' +
    design.name + '</strong><span>' + design.type + '</span></span></button>').join('');
  drawThumbnails();
}

function drawThumbnails() {
  for (const canvas of $('projects').querySelectorAll('canvas')) {
    const id = canvas.dataset.thumbnail;
    draw(canvas, id, geometry(id, defaults(id)), 'iso', true);
  }
}

function renderView() {
  $('view-switch').innerHTML = [['iso', '3D', '3D view'], ['top', 'Top', 'Top view']].map(([id, label, description]) =>
    '<button type="button" aria-label="' + description + '" aria-pressed="' + (view === id) + '" data-view="' + id + '">' + label + '</button>').join('');
}

function renderSettings() {
  const state = states[selected];
  const design = DESIGNS[selected];
  drawTabs($('input-tabs'), inputs, settings, 'settings-panel');
  if (settings === 'dimensions') {
    const preset = selected === 'bed' ? select('mattress', 'Mattress size', [...Object.keys(MATTRESSES), 'Custom'].map(value => [value, value]), state.mattress) : '';
    const fields = design.dims.map(([key, label, min, max]) => field(key, label, state[key], 'in', min, max));
    $('settings-panel').innerHTML = '<div class="field-grid dimensions-grid">' + preset + fields.join('') + '</div>' +
      '<p class="help panel-note">' + (selected === 'bed'
        ? 'Measure your mattress before using a preset. The frame adds ½ in of clearance at each side and end.'
        : 'Overall dimensions include the top. The top overhangs the base by 1 in on all sides.') + '</p>';
    return;
  }
  if (settings === 'materials') {
    const controls = design.lumber.map(([role, title, sizes]) => {
      const size = STOCK[state.sizes[role]];
      return select('size:' + role, title, sizes.map(key => [key, nominal(key)]), state.sizes[role], inches(size.t) + ' × ' + inches(size.w) + ' in actual');
    }).join('');
    const rows = [...new Set(Object.values(state.sizes))].map(size => {
      const item = stockSetting(state, size);
      return '<div class="price-row"><strong>' + nominal(size) + '</strong>' +
        select('stockLength:' + size, 'Stock length', LENGTHS.map(length => [length, length + ' ft']), item.length) +
        field('stockPrice:' + size, 'Price per board', Number.isFinite(item.price) ? Math.round(item.price * 100) / 100 : item.price, 'USD') + '</div>';
    }).join('');
    const items = geometry(selected, defaults(selected)).hardware;
    const availableItems = estimate.hardware ?? calculate(selected, defaults(selected)).hardware;
    const hardware = availableItems.map(({ id, name }) => {
      const item = hardwareSetting(state, id);
      return '<div class="price-row"><strong>' + name + '</strong>' + field('packSize:' + id, 'Units per pack', item.packSize, '', 1, 10000, 1) +
        field('hardwarePrice:' + id, 'Price per pack', item.price, 'USD') + '</div>';
    }).join('');
    $('settings-panel').innerHTML = group('Board sizes', 'Nominal sizes are shown in the cut list. Geometry uses the actual dimensions below.', '<div class="field-grid">' + controls + '</div>') +
      group('Lumber pricing', 'Starter prices are examples. Use the shelf price for the selected stock length.', rows) +
      group('Hardware & supplies', '', '<details class="pricing-details"><summary>Edit pack sizes and prices (' + Object.keys(items).length + ' items)</summary>' + hardware + '</details>') +
      group('Other allowances', 'Spare boards round up for each lumber size.', '<div class="field-grid">' + field('reserve', 'Spare boards', state.reserve, '%', 0, 100) + field('extra', 'Additional materials', state.extra, 'USD') + '</div>');
    return;
  }
  $('settings-panel').innerHTML = '<div class="field-grid">' + field('hours', 'Labor hours', state.hours, 'hr', 0, 1000) +
    field('rate', 'Hourly rate', state.rate, 'USD/hr', 0, 10000) + field('margin', 'Target gross margin', state.margin, '%', 0, 99) +
    '</div><p class="help panel-note">Selling price = (materials + labor) ÷ (1 − margin), rounded up to the next whole dollar. Profit is before overhead, fees and taxes.</p>';
}

function renderDrawing() {
  const plan = estimate.plan && !estimate.plan.problems.length ? estimate.plan : null;
  const label = plan ? plan.dims.map((value, i) => dimensionsFor[i] + ' ' + inches(value) + ' inches').join(', ') : '';
  $('drawing').setAttribute('aria-label', DESIGNS[selected].name + ' ' + (view === 'top' ? 'top' : 'three-dimensional') + ' view. ' + label);
  $('drawing-error').hidden = !!plan;
  if (!plan) $('drawing-error').textContent = estimate.dimensionErrors[0]?.message ?? estimate.plan?.problems[0] ?? 'Enter valid dimensions to show the drawing.';
  $('dimensions-caption').innerHTML = plan ? plan.dims.map((value, i) => '<span><small>' + dimensionsFor[i] + '</small><strong>' +
    inches(value) + ' in</strong></span>').join('') : '<span>Overall dimensions will appear here.</span>';
  draw($('drawing'), selected, plan, view);
}

function renderEstimate() {
  const money = estimate.sell == null ? '—' : '$' + new Intl.NumberFormat('en-US').format(estimate.sell);
  $('selling-price').textContent = money;
  $('margin-caption').textContent = estimate.sell != null ? inches(states[selected].margin) + '% target gross margin' : 'Review setup to calculate a price';
  const rows = [['Est. materials', estimate.materials], ['Labor', estimate.labor], ['Build cost', estimate.build], ['Est. gross profit', estimate.profit]];
  $('estimate-breakdown').innerHTML = rows.map(([label, amount]) => '<div><dt>' + label + '</dt><dd>' + dollars(amount) + '</dd></div>').join('');
  $('shop-button').innerHTML = icon('list', 18) + 'Open shopping list';
  $('shop-button').disabled = !estimate.lumber;
}

function table(headers, body) {
  return '<div class="table-wrap"><table><thead><tr>' + headers.map(label => '<th scope="col">' + label + '</th>').join('') +
    '</tr></thead><tbody>' + body + '</tbody></table></div>';
}

function shoppingRows(items, state) {
  return items.map(item => {
    const wood = !!item.size;
    const qty = wood ? item.qty : item.packs;
    const token = wood ? item.length + 'ft/' + qty : item.packSize + 'pack/' + qty;
    const label = wood ? nominal(item.size) + ' × ' + item.length + ' ft' : item.name;
    const detail = wood ? qty + (qty === 1 ? ' board' : ' boards') + (item.spares ? ' · ' + item.spares + ' spare' : '') :
      qty + (qty === 1 ? ' pack' : ' packs') + ' · ' + item.packSize + ' per pack';
    return '<label class="shopping-item"><input type="checkbox" data-shop="' + item.key + '" data-token="' + token +
      '"' + (state.checked[item.key] === token ? ' checked' : '') + '><span><strong>' + label +
      '</strong><small>' + detail + '</small></span><strong>' + dollars(item.cost) + '</strong></label>';
  }).join('');
}

function renderResults() {
  const state = states[selected];
  drawTabs($('result-tabs'), outputs, results, 'result-panel');
  const panel = $('result-panel');
  if (results === 'tools') {
    renderPlanTools(panel);
    $('results-summary').textContent = 'Tool requirements for this design.';
    return;
  }
  if (!estimate.lumber) {
    $('results-summary').textContent = 'Set valid dimensions to generate your estimate.';
    panel.innerHTML = '<p class="empty">' + (estimate.dimensionErrors[0]?.message ?? estimate.plan?.problems[0] ?? 'Review your design settings.') + '</p>';
    return;
  }
  const { plan, lumber, hardware, issues, priceErrors } = estimate;
  const partCount = plan.parts.reduce((sum, item) => sum + item.qty, 0);
  const boardCount = lumber.reduce((sum, item) => sum + item.qty, 0);
  $('results-summary').textContent = partCount + ' cut pieces' + (issues.length ? ' · stock needs review' : ' · ' + boardCount + ' stock boards');
  if (results === 'cuts') {
    const content = plan.parts.map(item => '<tr><th scope="row">' + item.name + (item.rip === null ? '' :
      '<small>Rip 2 outside boards to ' + inches(item.rip) + ' in wide each</small>') + '</th><td>' + nominal(item.size) + '</td><td>' + item.qty +
      '</td><td>' + inches(item.length) + ' in</td></tr>').join('');
    let note = 'Finished lengths. The stock estimate adds saw kerf and end trim separately.';
    if (selected === 'bed') note += ' Modeled slat gap: ' + inches(plan.details.slatGap) + ' in.';
    panel.innerHTML = table(['Part', 'Stock', 'Qty', 'Cut length'], content) + '<p class="help table-note">' + note + '</p>';
  } else if (results === 'hardware') {
    const content = hardware.map(item => '<tr><th scope="row">' + item.name + '<small>' + item.note + '</small></th><td>' + item.required +
      '</td><td>' + (item.packs ?? '—') + '</td><td>' + dollars(item.cost) + '</td></tr>').join('');
    panel.innerHTML = table(['Item', 'Units', 'Packs', 'Cost'], content) +
      '<p class="help table-note">Budget quantities. Confirm connector types, ratings, fasteners and bracing in the reviewed plan.</p>';
  } else {
    const errors = [...issues, ...priceErrors];
    panel.innerHTML = (errors.length ? '<div class="empty" role="status"><strong>Review lumber and prices</strong><ul>' +
      errors.map(error => '<li>' + error.message + '</li>').join('') + '</ul><button type="button" class="text-button" id="fix-materials">Edit lumber & prices</button></div>' : '') +
      '<div class="shopping-grid"><section><h3>Lumber</h3>' + shoppingRows(lumber.filter(item => !item.tooLong), state) + '</section><section><h3>Hardware &amp; supplies</h3>' +
      shoppingRows(hardware.filter(item => item.packs !== null), state) + '</section></div>' +
      '<div class="shop-total">' + (state.extra > 0 ? '<p><span>Additional materials</span><strong>' + dollars(state.extra) + '</strong></p>' : '') +
      '<p><span>Estimated material total</span><strong>' + dollars(estimate.materials) + '</strong></p></div>';
  }
}

function renderPlanTools(panel) {
  const shelf = readShelf();
  const rippedPart = estimate.plan?.parts.find(part => part.key === 'planks');
  const rip = !rippedPart || rippedPart.rip !== null;
  const groups = toolGroups(selected, { rip });
  const done = groups.filter(group => covered(group, shelf)).length;
  const shelfUrl = 'tools.html?plan=' + selected + (rip ? '' : '&amp;rip=0');
  const rows = groups.map(group => {
    const ready = covered(group, shelf);
    const options = group.options.map(option => '<span class="tool-option">' + option.map(id =>
      '<a href="' + shelfUrl + '#tool-' + id + '" class="tool-reference' + (hasTool(shelf, id) ? ' tool-owned' : '') + '">' +
      (hasTool(shelf, id) ? '<span aria-label="On shelf">✓</span> ' : '') + CATALOG[id].name + '</a>').join('<span class="tool-and">+</span>') + '</span>')
      .join('<span class="tool-or">or</span>');
    return '<li class="plan-tool-row"><div><h3>' + group.name + '</h3><div class="tool-options">' + options + '</div>' +
      (group.note ? '<p>' + group.note + '</p>' : '') + '</div><span class="tool-state' + (ready ? ' covered' : '') + '">' +
      (ready ? 'Covered' : 'Need tools') + '</span></li>';
  }).join('');
  panel.innerHTML = '<div class="plan-tools"><div class="plan-tools-overview"><div><h3>' + done + ' of ' + groups.length +
    ' tool groups covered</h3><p>One complete option covers a group. A plus sign joins tools you need together.</p></div><a class="shelf-link" href="' + shelfUrl +
    '">' + shelfIcon + ' Open Tool Shelf</a></div><ul class="plan-tool-list">' + rows + '</ul>' +
    '<p class="help tool-plan-caveat">This list is for planning. Confirm tool capacity, setup, dust control and protection for your materials and final joinery. ' +
    '<a href="https://www.osha.gov/etools/woodworking" target="_blank" rel="noopener">Woodworking safety reference</a></p></div>';
}

function renderErrors() {
  const errors = [...estimate.dimensionErrors, ...(estimate.issues ?? []), ...(estimate.priceErrors ?? []), ...(estimate.laborErrors ?? [])];
  for (const field of $('settings-panel').querySelectorAll('[data-field-wrap]')) {
    const error = errors.find(item => item.key === field.dataset.fieldWrap);
    const control = field.querySelector('[data-field]');
    const text = field.querySelector('.field-error');
    control.setAttribute('aria-invalid', String(!!error));
    if (error) control.setAttribute('aria-describedby', text.id);
    else control.removeAttribute('aria-describedby');
    text.hidden = !error;
    text.textContent = error?.message ?? '';
  }
  const details = $('settings-panel').querySelector('details');
  if (details && errors.some(error => error.key.startsWith('hardwarePrice:') || error.key.startsWith('packSize:'))) details.open = true;
}

function renderAssumptions() {
  $('assumption-body').innerHTML = '<p><strong>Structural status: conceptual design, no structural validation.</strong> Cut dimensions and estimated quantities support planning. Obtain a reviewed plan and verify the finished piece for its intended use.</p><ul>' +
    DESIGNS[selected].notes.map(note => '<li>' + note + '</li>').join('') +
    '<li>Stock estimates use a ⅛ in kerf per cut and ½ in of total end trim on each board. The allocator groups cuts by size and fills boards longest cut first. Confirm straight, usable length and allow for defects or matching grain.</li>' +
    '<li>Prices are sample inputs in USD. The estimate includes whole boards, whole hardware packs and your allowances. Add sales tax, delivery and business overhead if they apply.</li></ul>' +
    '<p class="reference-links"><a target="_blank" rel="noopener" href="https://www.nist.gov/system/files/documents/2025/12/23/2026_HB130-IV_B_Method-of-Sale-20251215.pdf#page=22">NIST dry lumber dimensions</a>' +
    (selected === 'bed' ? '<a target="_blank" rel="noopener" href="https://help.tempurpedic.com/hc/en-us/articles/4405043341591-Can-I-use-a-slatted-foundation-platform-bed-with-my-Tempur-Pedic-mattress">Example mattress support requirements</a>' : '') + '</p>';
}

function update(rebuildInputs = false) {
  estimate = calculate(selected, states[selected]);
  if (rebuildInputs) renderSettings();
  renderErrors();
  renderDrawing();
  renderEstimate();
  renderResults();
}

function showProject() {
  const design = DESIGNS[selected];
  $('category').textContent = design.type;
  $('project-title').textContent = design.name;
  $('description').textContent = design.description;
  renderProjects();
  renderView();
  renderAssumptions();
  update(true);
}

$('shelf-link').insertAdjacentHTML('afterbegin', shelfIcon);
$('private-label').innerHTML = icon('lock', 17) + '<span>Private<span class="privacy-detail"> workspace</span></span>';
$('note-icon').innerHTML = icon('info', 19);
$('price-icon').innerHTML = icon('tag', 17);

$('projects').addEventListener('click', event => {
  const button = event.target.closest('[data-project]');
  if (!button || button.dataset.project === selected) return;
  selected = button.dataset.project;
  settings = 'dimensions';
  results = 'cuts';
  view = 'iso';
  save();
  showProject();
  $('projects').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});

$('view-switch').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (!button || button.dataset.view === view) return;
  view = button.dataset.view;
  renderView();
  renderDrawing();
  $('view-switch').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});

function activateTab(id, callback) {
  const node = $(id);
  node.addEventListener('click', event => {
    const target = event.target.closest('[data-tab]');
    if (!target || target.getAttribute('aria-selected') === 'true') return;
    callback(target.dataset.tab);
    $('tab-' + target.dataset.tab).focus({ preventScroll: true });
  });
  node.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = [...node.querySelectorAll('[data-tab]')];
    const current = tabs.indexOf(event.target);
    if (current < 0) return;
    event.preventDefault();
    const next = { Home: 0, End: tabs.length - 1, ArrowRight: (current + 1) % tabs.length, ArrowLeft: (current + tabs.length - 1) % tabs.length }[event.key];
    tabs[next].click();
  });
}

activateTab('input-tabs', tab => { settings = tab; renderSettings(); renderErrors(); });
activateTab('result-tabs', tab => { results = tab; renderResults(); });

$('settings-panel').addEventListener('input', event => {
  const control = event.target.closest('input[data-field]');
  if (!control) return;
  const value = Number.isFinite(control.valueAsNumber) ? control.valueAsNumber : null;
  const [field, key] = control.dataset.field.split(':');
  const state = states[selected];
  if (field === 'stockPrice') {
    const stock = state.stock[key] ??= {};
    (stock.prices ??= {})[stock.length ?? 8] = value;
  }
  else if (field === 'hardwarePrice' || field === 'packSize') (state.hardware[key] ??= {})[field === 'hardwarePrice' ? 'price' : field] = value;
  else state[field] = value;

  if (selected === 'bed' && (field === 'width' || field === 'depth')) {
    state.mattress = 'Custom';
    $('field-mattress').value = 'Custom';
  }
  save();
  update();
});

$('settings-panel').addEventListener('change', event => {
  const control = event.target.closest('select[data-field]');
  if (!control) return;
  const [field, key] = control.dataset.field.split(':');
  const state = states[selected];
  if (field === 'mattress') {
    state.mattress = control.value;
    if (Object.hasOwn(MATTRESSES, control.value)) [state.width, state.depth] = MATTRESSES[control.value];
  } else if (field === 'size') state.sizes[key] = control.value;
  else if (field === 'stockLength') {
    (state.stock[key] ??= {}).length = Number(control.value);
  }
  save();
  update(true);
  document.getElementById(control.id)?.focus({ preventScroll: true });
});

$('plan-tools-jump').addEventListener('click', event => {
  event.preventDefault();
  results = 'tools';
  renderResults();
  $('tab-tools').focus({ preventScroll: true });
  $('results').scrollIntoView({ block: 'start' });
});

$('shop-button').addEventListener('click', () => {
  results = 'shopping';
  renderResults();
  $('tab-shopping').focus({ preventScroll: true });
  $('results').scrollIntoView({ block: 'start' });
});

$('result-panel').addEventListener('change', event => {
  const box = event.target.closest('[data-shop]');
  if (!box) return;
  const checked = states[selected].checked;
  if (box.checked) checked[box.dataset.shop] = box.dataset.token;
  else delete checked[box.dataset.shop];
  save();
});

$('result-panel').addEventListener('click', event => {
  if (!event.target.closest('#fix-materials')) return;
  settings = 'materials';
  renderSettings();
  renderErrors();
  $('tab-materials').focus();
});

for (const link of document.querySelectorAll('a[href="#assumptions"]')) {
  link.addEventListener('click', () => { $('assumptions').open = true; });
}
$('reset').addEventListener('click', () => $('reset-dialog').showModal());
$('reset-dialog').addEventListener('close', event => {
  if (event.target.returnValue !== 'reset') return;
  event.target.returnValue = '';
  states[selected] = defaults(selected);
  save();
  update(true);
});

function refreshToolResults() {
  if (results === 'tools') renderResults();
}
window.addEventListener('storage', event => {
  if (event.key === SHELF_KEY || event.key === null) refreshToolResults();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshToolResults();
});

showProject();
if (page.get('view') === 'tools' && location.hash === '#results') {
  requestAnimationFrame(() => $('results').scrollIntoView({ block: 'start' }));
}
new ResizeObserver(renderDrawing).observe($('stage'));
new ResizeObserver(drawThumbnails).observe($('projects'));
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  renderDrawing();
  drawThumbnails();
});
