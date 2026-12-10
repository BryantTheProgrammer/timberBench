export const CATEGORIES = {
  measure: 'Measure & mark',
  cut: 'Cut & shape',
  assemble: 'Drill & assemble',
  workholding: 'Workholding',
  finish: 'Sand & finish',
  safety: 'Protect & collect',
  other: 'Other tools',
};

export const CATALOG = {
  tape: { name: 'Tape measure', category: 'measure', use: 'Check board lengths and assembled dimensions.' },
  square: { name: 'Combination square', category: 'measure', use: 'Mark square cuts and check corners.' },
  pencil: { name: 'Marking pencil', category: 'measure', use: 'Mark cut lines and layout points.' },
  level: { name: 'Spirit level', category: 'measure', use: 'Check the bed platform and assembled posts.' },
  miter: { name: 'Miter saw', category: 'cut', use: 'Crosscut stock to length. Check the saw’s capacity for your widest and thickest lumber.' },
  circular: { name: 'Circular saw', category: 'cut', use: 'Use with a suitable guide and work support for straight cuts.' },
  guide: { name: 'Saw guide', category: 'cut', use: 'A compatible straightedge or track for guiding a circular saw.' },
  handsaw: { name: 'Crosscut hand saw', category: 'cut', use: 'Make crosscuts by hand where practical.' },
  table: { name: 'Table saw', category: 'cut', use: 'Size top or seat boards to width with a suitable ripping setup.' },
  drill: { name: 'Drill / driver', category: 'assemble', use: 'Drill pilot holes and install compatible fasteners.' },
  bits: { name: 'Drill and driver bits', category: 'assemble', use: 'Match pilot bits and driver tips to the specified hardware.' },
  clamps: { name: 'Clamps', category: 'workholding', use: 'Secure parts and assemble joints. For glue-ups, check that the clamps span the panel.' },
  workbench: { name: 'Workbench', category: 'workholding', use: 'A stable work surface for supporting and assembling parts.' },
  sawhorses: { name: 'Sawhorses', category: 'workholding', use: 'A pair with appropriate support for the stock and task.' },
  block: { name: 'Sanding block', category: 'finish', use: 'Smooth surfaces by hand with suitable abrasives.' },
  sander: { name: 'Random-orbit sander', category: 'finish', use: 'Sand larger areas with compatible dust collection.' },
  brush: { name: 'Finish applicator', category: 'finish', use: 'A brush, pad or cloth specified for your finish.' },
  glasses: { name: 'Safety glasses', category: 'safety', use: 'Eye protection appropriate to the task.' },
  ears: { name: 'Hearing protection', category: 'safety', use: 'Select protection for the noise exposure in your workspace.' },
  dust: { name: 'Respiratory protection', category: 'safety', use: 'Select and fit protection for the actual dust or finish exposure.' },
  extractor: { name: 'Dust extractor', category: 'safety', use: 'Collect dust at the source with equipment suitable for the tool and dust.' },
};

const MARK = { name: 'Measure and mark', options: [['tape', 'square', 'pencil']] };
const SUPPORT = { name: 'Support and hold the work', options: [['workbench', 'clamps'], ['sawhorses', 'clamps']] };
const CUT = { name: 'Cut parts to length', options: [['miter'], ['circular', 'guide'], ['handsaw']] };
const RIP = {
  name: 'Rip the outer boards to width',
  options: [['table'], ['circular', 'guide']],
  note: 'Applies when the cut list calls for ripped boards. Another option is to source boards at their finished widths.',
};
const DRILL = { name: 'Drill and fasten', options: [['drill', 'bits']], note: 'Use bits and drivers that match the final hardware.' };
const LEVEL = { name: 'Check the platform and posts', options: [['level']] };
const SAND = { name: 'Sand surfaces', options: [['block'], ['sander', 'extractor']] };
const FINISH = { name: 'Apply the finish', options: [['brush']], note: 'Follow the finish maker’s application, ventilation and protective equipment instructions.' };
const SAFETY = { name: 'Plan for protection', options: [['glasses', 'ears', 'dust']], note: 'The shelf tracks these items. Confirm the protection and dust controls appropriate to your actual setup.' };

export function toolGroups(plan, { rip = true } = {}) {
  return [MARK, SUPPORT, CUT, ...(plan !== 'bed' && rip ? [RIP] : []), DRILL, ...(plan === 'bed' ? [LEVEL] : []), SAND, FINISH, SAFETY];
}

export function hasTool(shelf, id) {
  return shelf.inventory[id]?.owned === true;
}

export function covered(group, shelf) {
  return group.options.some(option => option.every(id => hasTool(shelf, id)));
}

export function toolsFor(plan, options) {
  return new Set(toolGroups(plan, options).flatMap(group => group.options.flat()));
}

export const SHELF_KEY = 'timberbench-tool-shelf-v1';
export const emptyShelf = () => ({ inventory: {}, custom: [] });
const cleanText = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : '';

export function normalizeShelf(data) {
  const shelf = emptyShelf();
  if (!data || typeof data !== 'object') return shelf;
  if (Array.isArray(data.custom)) {
    const seen = new Set();
    for (const raw of data.custom) {
      if (!raw || typeof raw.id !== 'string' || !/^custom-[a-z0-9-]+$/.test(raw.id) || seen.has(raw.id)) continue;
      const name = cleanText(raw.name, 70);
      if (!name || !Object.hasOwn(CATEGORIES, raw.category)) continue;
      shelf.custom.push({ id: raw.id, name, category: raw.category });
      seen.add(raw.id);
    }
  }
  for (const id of [...Object.keys(CATALOG), ...shelf.custom.map(item => item.id)]) {
    const item = data.inventory?.[id];
    if (item && typeof item === 'object') {
      shelf.inventory[id] = { owned: item.owned === true, location: cleanText(item.location, 100) };
    }
  }
  return shelf;
}

export function readShelf() {
  try { return normalizeShelf(JSON.parse(localStorage.getItem(SHELF_KEY))); }
  catch { return emptyShelf(); }
}

export function writeShelf(shelf) {
  try {
    localStorage.setItem(SHELF_KEY, JSON.stringify(shelf));
    return true;
  } catch {
    return false;
  }
}

export const escapeHtml = value => String(value).replace(/[&<>"']/g, symbol =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[symbol]);
