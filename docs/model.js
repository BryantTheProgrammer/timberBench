export const STOCK = {
  '1x3': { t: .75, w: 2.5, price: 4.48 },
  '1x4': { t: .75, w: 3.5, price: 5.48 },
  '1x6': { t: .75, w: 5.5, price: 8.98 },
  '1x8': { t: .75, w: 7.25, price: 12.48 },
  '2x2': { t: 1.5, w: 1.5, price: 4.28 },
  '2x3': { t: 1.5, w: 2.5, price: 4.98 },
  '2x4': { t: 1.5, w: 3.5, price: 5.28 },
  '2x6': { t: 1.5, w: 5.5, price: 9.48 },
  '2x8': { t: 1.5, w: 7.25, price: 12.48 },
  '4x4': { t: 3.5, w: 3.5, price: 18.98 },
};

export const LENGTHS = [6, 8, 10, 12, 14, 16];
export const KERF = .125;
export const TRIM = .5;

export const MATTRESSES = {
  Twin: [38, 75],
  Full: [54, 75],
  Queen: [60, 80],
  King: [76, 80],
  'California king': [72, 84],
};

export const DESIGNS = {
  bed: {
    name: 'Canopy Bed Frame',
    type: 'Bedroom',
    description: 'A four-post platform bed with an open canopy and a slatted base.',
    dims: [
      ['width', 'Mattress width', 30, 90],
      ['depth', 'Mattress length', 65, 100],
      ['height', 'Canopy height', 60, 108],
      ['deck', 'Platform height', 9, 30],
      ['gap', 'Max. slat gap', 1, 4],
    ],
    lumber: [
      ['post', 'Corner posts', ['4x4']],
      ['rail', 'Platform rails', ['2x6', '2x8']],
      ['canopy', 'Canopy rails', ['2x4', '2x6']],
      ['slat', 'Slats', ['1x4', '1x6', '2x4', '2x6']],
      ['beam', 'Center beam and feet', ['2x4', '2x6']],
      ['cleat', 'Slat cleats', ['2x2']],
    ],
    values: { width: 60, depth: 80, height: 84, deck: 15, gap: 3 },
    hours: 8,
    notes: [
      'The mattress opening adds ½ in of clearance per side and per end. Rails fit between the posts. Platform height is measured to the top of the slats.',
      'Two cleats and a center beam with two floor-bearing feet are included. Slat gaps are distributed across the full opening, including both ends. Enter the gap required by your mattress maker and verify its slat width, support and warranty requirements.',
      'Have a qualified reviewer check post and canopy bracing, lateral stability, rail connections, support and fastener specs. Budget separate hardware and blocking if the final design calls for them.',
    ],
  },
  table: {
    name: 'Side Table',
    type: 'Living room',
    description: 'A compact apron-base table with a solid wood top.',
    dims: [['width', 'Overall width', 12, 32], ['depth', 'Overall depth', 12, 30], ['height', 'Overall height', 15, 35]],
    lumber: [
      ['post', 'Legs', ['2x2', '4x4']],
      ['rail', 'Aprons', ['1x4', '1x6', '2x4']],
      ['top', 'Top boards', ['1x6', '1x8', '2x6', '2x8']],
    ],
    values: { width: 22, depth: 18, height: 23 },
    hours: 3,
    notes: [
      'The top overhangs the base by 1 in on all sides. The aprons fit between the legs, directly below the top.',
      'The top is modeled as an edge glue-up. Rip the two outer boards equally to reach the specified depth. Cut lengths describe finished parts and leave stock for end trimming separately.',
      'Check apron joinery and lateral stability, and specify tabletop fasteners that allow for wood movement.',
    ],
  },
  bench: {
    name: 'Entry Bench',
    type: 'Entryway',
    description: 'A straight plank seat on a six-leg base with a center apron.',
    dims: [['width', 'Overall length', 30, 84], ['depth', 'Overall depth', 12, 24], ['height', 'Seat height', 15, 24]],
    lumber: [
      ['post', 'Legs', ['4x4', '2x2']],
      ['rail', 'Aprons', ['2x4', '2x6']],
      ['top', 'Seat boards', ['2x6', '2x8']],
    ],
    values: { width: 48, depth: 16, height: 18 },
    hours: 5,
    notes: [
      'The seat overhangs the base by 1 in. A middle pair of legs splits the long aprons into equal spans.',
      'The seat is modeled as an edge glue-up. Rip both outer boards equally to reach the specified depth.',
      'Have a qualified reviewer check seating loads, seat span, stability, wood movement and all connections before putting it into service.',
    ],
  },
};

const ITEM = {
  rail: ['Bed rail connector set', 4.75, 1, 'One assembly allowance per platform rail end.'],
  canopy: ['Canopy connector set', 2.65, 1, 'One allowance per canopy rail end. Bracing is separate.'],
  beam: ['Center beam hanger', 3.75, 1, 'Size to the selected beam and final load requirements.'],
  feet: ['Beam-to-foot connector', 3.00, 1, 'Allowance for two center supports.'],
  cleat: ['Cleat screw', 9.50, 25, 'Budget allowance for the two cleats.'],
  slat: ['Slat screw', 8.25, 50, 'Allowance for three fastening points per slat.'],
  apron: ['Apron joinery screw', 8.50, 25, 'Budget allowance for apron-to-leg joinery.'],
  top: ['Wood-movement top fastener', 7.50, 8, 'For the solid top or seat; verify travel and fit.'],
  glue: ['Wood glue', 7.25, 1, 'One bottle allowance for the glue-up.'],
  finish: ['Finishing supplies', 18.00, 1, 'Finish and abrasives allowance.'],
};

export function defaults(id) {
  const design = DESIGNS[id];
  return {
    ...design.values,
    mattress: id === 'bed' ? 'Queen' : '',
    sizes: Object.fromEntries(design.lumber.map(([role, , options]) => [role, options[0]])),
    stock: {}, hardware: {}, checked: {},
    hours: design.hours, rate: 40, margin: 30, extra: 0, reserve: 0,
  };
}

function part(key, name, size, qty, length, rip = null) {
  return { key, name, size, qty, length, rip };
}

export function geometry(id, state) {
  const { width, depth, height, deck, gap, sizes } = state;
  const p = STOCK[sizes.post].w;
  const t = STOCK[sizes.rail].t;
  const railDepth = STOCK[sizes.rail].w;
  if (id === 'bed') {
    const innerW = width + 1;
    const innerD = depth + 1;
    const outerW = innerW + 2 * p;
    const outerD = innerD + 2 * p;
    const slat = STOCK[sizes.slat];
    const slatN = Math.ceil((innerD - gap) / (slat.w + gap) - 1e-9);
    const slatGap = (innerD - slatN * slat.w) / (slatN + 1);
    const beam = STOCK[sizes.beam];
    const cleat = STOCK[sizes.cleat];
    const canopy = STOCK[sizes.canopy];
    const footLength = deck - slat.t - beam.w;
    const problems = [];
    if (footLength <= 0) problems.push('Raise the platform to fit the slats and center beam above the floor.');
    if (deck - railDepth <= 0 || deck - slat.t - cleat.w <= 0) problems.push('Raise the platform to fit the rails and cleats above the floor.');
    if (slat.t + cleat.w > railDepth) problems.push('Choose deeper platform rails so the slats and cleats fit.');
    if (slatGap < 0) problems.push('Choose narrower slats or increase the maximum slat gap.');
    return {
      dims: [outerW, outerD, height], problems,
      parts: [
        part('posts', 'Corner posts', sizes.post, 4, height),
        part('side', 'Long platform rails', sizes.rail, 2, innerD),
        part('end', 'End platform rails', sizes.rail, 2, innerW),
        part('canopy-side', 'Long canopy rails', sizes.canopy, 2, innerD),
        part('canopy-end', 'End canopy rails', sizes.canopy, 2, innerW),
        part('slats', 'Mattress slats', sizes.slat, slatN, innerW),
        part('cleats', 'Slat cleats', sizes.cleat, 2, innerD),
        part('beam', 'Center beam', sizes.beam, 1, innerD),
        part('feet', 'Center support feet', sizes.beam, 2, footLength),
      ],
      hardware: { rail: 8, canopy: 8, beam: 2, feet: 2, cleat: 2 * (Math.ceil(innerD / 8) + 1), slat: slatN * 3, finish: 1 },
      details: { p, t, railDepth, deck, innerW, innerD, slat, slatN, slatGap, cleat, beam, canopy, footLength },
    };
  }
  const bench = id === 'bench';
  const top = STOCK[sizes.top];
  const legHeight = height - top.t;
  const widthBetween = width - 2 - (bench ? 3 : 2) * p;
  const depthBetween = depth - 2 - 2 * p;
  const topCount = Math.ceil(depth / top.w - 1e-9);
  const outerPlank = top.w - (topCount * top.w - depth) / 2;
  const problems = [];
  if (widthBetween <= 0 || depthBetween <= 0) problems.push('Increase the top dimensions to leave space between the selected legs.');
  if (legHeight <= railDepth) problems.push('Increase the height to leave clearance below the aprons.');
  return {
    dims: [width, depth, height], problems,
    parts: [
      part('legs', 'Legs', sizes.post, bench ? 6 : 4, legHeight),
      part('long', 'Long aprons', sizes.rail, bench ? 4 : 2, widthBetween / (bench ? 2 : 1)),
      part('cross', 'Cross aprons', sizes.rail, bench ? 3 : 2, depthBetween),
      part('planks', bench ? 'Seat boards' : 'Top boards', sizes.top, topCount, width, outerPlank < top.w - 1e-8 ? outerPlank : null),
    ],
    hardware: { apron: bench ? 28 : 16, top: bench ? 10 : 6, glue: 1, finish: 1 },
    details: { p, t, railDepth, top, legHeight, topCount, outerPlank, bench },
  };
}

// First-fit decreasing. Each board reserves end trim and each part reserves one kerf.
export function pack(parts, stockInches) {
  const boards = [];
  const cuts = parts.flatMap(({ length, qty, name }) => Array.from({ length: qty }, () => ({ length, name })));
  cuts.sort((a, b) => b.length - a.length);
  for (const cut of cuts) {
    const need = cut.length + KERF;
    if (need > stockInches - TRIM + 1e-8) return { boards: [], tooLong: cut };
    let board = boards.find(candidate => candidate.remaining + 1e-8 >= need);
    if (!board) {
      board = { remaining: stockInches - TRIM, cuts: [] };
      boards.push(board);
    }
    board.cuts.push(cut);
    board.remaining -= need;
  }
  return { boards };
}

export function stockSetting(state, size) {
  const length = state.stock[size]?.length ?? 8;
  const prices = state.stock[size]?.prices ?? {};
  return { length, price: Object.hasOwn(prices, length) ? prices[length] : STOCK[size].price + (length - 8) * 1.4 };
}

export function hardwareSetting(state, key) {
  const [, price, packSize] = ITEM[key];
  return { price: Object.hasOwn(state.hardware[key] ?? {}, 'price') ? state.hardware[key].price : price, packSize: Object.hasOwn(state.hardware[key] ?? {}, 'packSize') ? state.hardware[key].packSize : packSize };
}

const inRange = (number, min, max) => Number.isFinite(number) && number >= min && number <= max;
const toCents = value => Math.round((value + Number.EPSILON) * 100);

export function calculate(id, state) {
  const design = DESIGNS[id];
  const dimensionErrors = design.dims.filter(([key, , min, max]) => !inRange(state[key], min, max))
    .map(([key, name, min, max]) => ({ key, message: name + ' must be between ' + min + ' and ' + max + ' in.' }));
  if (dimensionErrors.length) return { dimensionErrors };
  const plan = geometry(id, state);
  if (plan.problems.length) return { dimensionErrors: [], plan };
  const lumber = [];
  const hardware = [];
  const issues = [];
  const priceErrors = [];
  const reserveOk = inRange(state.reserve, 0, 100);
  if (!reserveOk) priceErrors.push({ key: 'reserve', message: 'Spare boards must be between 0% and 100%.' });
  for (const size of new Set(plan.parts.map(item => item.size))) {
    const { length, price } = stockSetting(state, size);
    const { boards, tooLong } = pack(plan.parts.filter(item => item.size === size), length * 12);
    if (tooLong) issues.push({ key: 'stockLength:' + size, message: nominal(size) + ' needs longer stock for ' + tooLong.name.toLowerCase() + ' (' + inches(tooLong.length) + ' in plus kerf and trim).' });
    const priceOk = inRange(price, 0, 100000);
    if (!priceOk) priceErrors.push({ key: 'stockPrice:' + size, message: 'Enter a valid per-board price for ' + size + '.' });
    const spares = reserveOk ? Math.ceil(boards.length * state.reserve / 100) : 0;
    const qty = boards.length + spares;
    lumber.push({ key: 'wood:' + size, size, length, price, boards, spares, qty, tooLong, cost: priceOk ? qty * toCents(price) / 100 : null });
  }
  for (const [key, required] of Object.entries(plan.hardware)) {
    const [name, , , note] = ITEM[key];
    const { price, packSize } = hardwareSetting(state, key);
    const priceOk = inRange(price, 0, 100000);
    const packOk = Number.isInteger(packSize) && inRange(packSize, 1, 10000);
    if (!priceOk) priceErrors.push({ key: 'hardwarePrice:' + key, message: 'Enter a valid pack price for ' + name.toLowerCase() + '.' });
    if (!packOk) priceErrors.push({ key: 'packSize:' + key, message: name + ' pack size must be a whole number from 1 to 10,000.' });
    const packs = packOk ? Math.ceil(required / packSize) : null;
    hardware.push({ key: 'item:' + key, id: key, name, note, required, price, packSize, packs, cost: priceOk && packOk ? packs * toCents(price) / 100 : null });
  }
  if (!inRange(state.extra, 0, 100000)) priceErrors.push({ key: 'extra', message: 'Enter a valid additional materials cost.' });
  const laborErrors = [
    ['hours', 'Labor hours', 0, 1000], ['rate', 'Hourly rate', 0, 10000], ['margin', 'Target margin', 0, 99],
  ].filter(([key, , min, max]) => !inRange(state[key], min, max))
    .map(([key, name, min, max]) => ({ key, message: name + ' must be between ' + min + ' and ' + max + '.' }));
  const materialCents = issues.length || priceErrors.length ? null :
    [...lumber, ...hardware].reduce((sum, item) => sum + toCents(item.cost), toCents(state.extra));
  const laborCents = laborErrors.some(error => error.key !== 'margin') ? null : toCents(state.hours * state.rate);
  const build = materialCents === null || laborCents === null ? null : (materialCents + laborCents) / 100;
  const sell = build === null || laborErrors.length ? null : Math.ceil((materialCents + laborCents) / (100 - state.margin) - 1e-9);
  return {
    dimensionErrors: [], plan, lumber, hardware, issues, priceErrors, laborErrors,
    materials: materialCents === null ? null : materialCents / 100,
    labor: laborCents === null ? null : laborCents / 100,
    build, sell, profit: sell === null ? null : Math.round((sell - build) * 100) / 100,
  };
}

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const inches = value => number.format(value);
export const dollars = value => value == null ? '—' : currency.format(value);
export const nominal = size => size.replace('x', ' × ');
