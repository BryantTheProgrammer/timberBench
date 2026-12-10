import { inches } from './model.mjs';

const palettes = {
  frame: ['#c89762', '#aa7141', '#bb8150'],
  rail: ['#cb9c65', '#a36a3d', '#ba8050'],
  top: ['#e1b989', '#b98551', '#c89865'],
  light: ['#dbb184', '#b18457', '#c79a6d'],
};

function components(id, plan) {
  const [width, depth, height] = plan.dims;
  const d = plan.details;
  const { p, t, railDepth } = d;
  const boxes = [];
  const add = (x, y, z, w, l, h, color) => boxes.push({ x, y, z, w, l, h, color });
  if (id === 'bed') {
    const { deck, innerW, innerD, slat, slatN, slatGap, cleat, beam, canopy, footLength } = d;
    const post = (x, y) => add(x, y, 0, p, p, height, 'frame');
    const frame = (z, thickness, section, near) => {
      const edge = near ? width - p : p - thickness;
      const end = near ? depth - p : p - thickness;
      add(edge, p, z, thickness, innerD, section, 'rail');
      add(p, end, z, innerW, thickness, section, 'rail');
    };
    post(0, 0);
    frame(deck - railDepth, t, railDepth, false);
    add(p, p, deck - slat.t - cleat.w, cleat.t, innerD, cleat.w, 'frame');
    const cx = (width - beam.t) / 2;
    for (const fraction of [1 / 3, 2 / 3]) add(cx, p + innerD * fraction - beam.w / 2, 0, beam.t, beam.w, footLength, 'frame');
    add(cx, p, footLength, beam.t, innerD, beam.w, 'rail');
    add(width - p - cleat.t, p, deck - slat.t - cleat.w, cleat.t, innerD, cleat.w, 'frame');
    for (let i = 0; i < slatN; i++) add(p, p + slatGap * (i + 1) + slat.w * i, deck - slat.t, innerW, slat.w, slat.t, i % 2 ? 'top' : 'light');
    frame(deck - railDepth, t, railDepth, true);
    post(width - p, 0);
    post(0, depth - p);
    frame(height - canopy.w, canopy.t, canopy.w, false);
    frame(height - canopy.w, canopy.t, canopy.w, true);
    post(width - p, depth - p);
  } else {
    const { top, topCount, outerPlank, legHeight, bench } = d;
    const start = 1;
    const end = width - 1 - p;
    const back = depth - 1 - p;
    const legXs = bench ? [start, (width - p) / 2, end] : [start, end];
    for (const x of legXs) add(x, start, 0, p, p, legHeight, 'frame');
    for (const x of legXs) add(x + (p - t) / 2, start + p, legHeight - railDepth, t, back - start - p, railDepth, 'rail');
    for (const y of [start, back]) {
      legXs.slice(1).forEach((x, i) => add(legXs[i] + p, y + (p - t) / 2, legHeight - railDepth, x - legXs[i] - p, t, railDepth, 'rail'));
    }
    for (const x of legXs) add(x, back, 0, p, p, legHeight, 'frame');
    let y = 0;
    for (let i = 0; i < topCount; i++) {
      const board = i === 0 || i === topCount - 1 ? outerPlank : top.w;
      add(0, y, legHeight, width, board, top.t, i % 2 ? 'light' : 'top');
      y += board;
    }
  }
  return boxes;
}

export function draw(canvas, id, plan, view = 'iso', small = false) {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  if (!plan) return;
  const appearance = getComputedStyle(canvas);
  const paint = property => appearance.getPropertyValue(property).trim();
  const [w, d, h] = plan.dims;
  const top = view === 'top';
  const raw = top ? (x, y) => [x, y] : (x, y, z) => [x * .88 - y * .62, x * .31 + y * .36 - z * .88];
  const verts = [0,w].flatMap(x => [0,d].flatMap(y => [0,h].map(z => raw(x,y,z))));
  const xs = verts.map(point => point[0]);
  const ys = verts.map(point => point[1]);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  const padX = small ? 8 : (width <= 450 ? 41 : 71);
  const padY = small ? 6 : 35;
  const scale = Math.min((width - 2 * padX) / spanX, (height - 2 * padY) / spanY);
  if (scale <= 0) return;
  const project = (x, y, z) => {
    const [a, b] = raw(x, y, z);
    return [(width - spanX * scale) / 2 + (a - minX) * scale, (height - spanY * scale) / 2 + (b - minY) * scale - (small || top ? 0 : 6)];
  };
  function polygon(points, fill, edge = null) {
    ctx.beginPath();
    points.forEach(([x,y], index) => index ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) {
      ctx.lineWidth = small ? .55 : .9;
      ctx.strokeStyle = edge;
      ctx.stroke();
    }
  }
  function line(a, b, color, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  const floor = [project(-1,-1,0), project(w + 3,-1,0), project(w + 3,d + 3,0), project(-1,d + 3,0)];
  if (!top) polygon(floor.map(([x, y]) => [x + (small ? 1 : 5), y + (small ? 2 : 8)]), paint('--drawing-shadow'));
  const visible = components(id, plan);
  if (top) visible.sort((a, b) => a.z + a.h - b.z - b.h);
  for (const { x, y, z, w: bw, l, h: bh, color } of visible) {
    const [light, dark, middle] = palettes[color];
    const xx = x + bw, yy = y + l, zz = z + bh;
    const a = project(x,y,zz), b = project(xx,y,zz), c = project(xx,yy,zz), e = project(x,yy,zz);
    const edge = 'rgba(83,54,32,.63)';
    if (!top) {
      polygon([b,c,project(xx,yy,z),project(xx,y,z)], dark, edge);
      polygon([e,c,project(xx,yy,z),project(x,yy,z)], middle, edge);
    }
    polygon([a,b,c,e], light, edge);
    if (!small && (color === 'light' || color === 'top')) {
      for (const fraction of [.28, .69]) {
        line(project(x + bw * .07, y + l * fraction, zz), project(xx - bw * .10, y + l * (fraction + .035), zz), 'rgba(132,79,41,.30)', .65);
      }
    }
  }
  if (small) return;
  function dimension(a, b, label) {
    const color = paint('--drawing-ink');
    line(a,b,color,.9);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) / length * 4;
    const ny = (b[0] - a[0]) / length * 4;
    for (const [x,y] of [a,b]) line([x-nx,y-ny],[x+nx,y+ny],color,1);
    const x = (a[0]+b[0])/2;
    const y = (a[1]+b[1])/2;
    ctx.font = '600 ' + paint('--drawing-text-size') + ' ' + paint('--sans');
    const size = ctx.measureText(label).width;
    ctx.fillStyle = paint('--drawing-paper');
    ctx.fillRect(x - size / 2 - 4, y - 9, size + 8, 18);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(label,x,y);
  }
  const offset = (point, dx, dy) => [point[0] + dx, point[1] + dy];
  if (top) {
    dimension(offset(project(0,d,0),0,19), offset(project(w,d,0),0,19), inches(w) + '″');
    dimension(offset(project(w,0,0),18,0), offset(project(w,d,0),18,0), inches(d) + '″');
  } else {
    dimension(offset(project(0,d,0),-4,15), offset(project(w,d,0),-4,15), inches(w) + '″');
    dimension(offset(project(w,0,0),14,15), offset(project(w,d,0),14,15), inches(d) + '″');
    dimension(offset(project(w,0,0),15,-7), offset(project(w,0,h),15,-7), inches(h) + '″');
  }
}
