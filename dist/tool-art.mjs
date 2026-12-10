const SHAPES = {
  tape: '<rect x="30" y="21" width="48" height="43" rx="15" class="grip"/><path d="M43 63h56v-9h-9m-16 1v8m10-6v6m-20-4v4" class="metal"/><circle cx="54" cy="42" r="10" class="accent"/><path d="M50 43h8m-4-4v8"/>',
  square: '<path d="M34 17h13v42h48v11H34z" class="metal"/><path d="M46 55h38v12H46z" class="grip"/><path d="M34 25h7m-7 8h5m-5 8h7m-7 8h5m16 12v5m8-5v4m8-4v5"/>',
  pencil: '<path d="M30 51 83 20l12 11-53 32-20 4z" class="accent"/><path d="m30 51 12 12-20 4z" class="metal"/><path d="m22 67 7-12 7 9z" class="grip"/><path d="m35 56 54-32"/>',
  level: '<rect x="19" y="34" width="92" height="15" rx="5" class="accent"/><rect x="50" y="37" width="30" height="9" rx="4" class="metal"/><path d="M53 39h3m18 4h3m-43-6v8m58-8v8"/><circle cx="65" cy="42" r="2.2" fill="currentColor"/>',
  miter: '<path d="M22 62h83v9H22zM29 61V49h11v12m44 0V49h11v12" class="metal"/><path d="m78 26 14-9 13 13-10 9-9-7-8 4" class="grip"/><circle cx="60" cy="43" r="23" class="metal"/><path d="M37 43a23 23 0 0 1 46 0z" class="accent"/><circle cx="60" cy="44" r="6"/><path d="m49 54-4 4m16-1v8m10-12 5 4"/>',
  circular: '<path d="M26 59h81v8H26z" class="metal"/><circle cx="57" cy="49" r="23" class="metal"/><path d="M35 55V42a21 21 0 0 1 39-10l15 7v20H35z" class="accent"/><path d="M51 31v-9h31c9 0 14 6 14 14v11h-9V33H64v5" class="grip"/><circle cx="56" cy="45" r="5"/>',
  guide: '<path d="m22 58 70-36 12 8-69 36z" class="metal"/><path d="m29 62 71-36m-54 23 6 4m6-10 6 4m6-10 6 4m6-10 6 4"/>',
  handsaw: '<path d="m27 50 58-29 10 19-49 28-4-6-5 1-3-5-5 1z" class="metal"/><path d="m84 23 9-7c8-4 16 2 16 10v10l-14 6zm10 2 5-3 3 3v7l-6 2z" class="grip"/>',
  table: '<path d="M39 50 33 73m57-23 7 23M36 68h59" class="metal"/><path d="M21 43h88v9H21z" class="grip"/><path d="M48 43a16 16 0 0 1 32 0z" class="metal"/><path d="m54 39 3-4m8 0 3-4m5 8 4-1m12 4V32h11v10" class="accent"/>',
  drill: '<path d="M35 23h42l12 10v12H58l-4 18H40l1-22H28V29z" class="grip"/><path d="M35 23h39l11 8H36zM35 63h24l8 5v5H32v-5z" class="accent"/><path d="M87 33h12v10H87zM99 38h16" class="metal"/><path d="M44 45h9m-12 7h9"/>',
  bits: '<path d="M32 39h63v31H32z" class="grip"/><path d="M42 57V28l4-7 4 7v29m6 0V25l4-8 4 8v32m7 0V30l4-6 4 6v27m6 0V36l4-6 4 6v21" class="metal"/><path d="M33 58h61" class="accent"/>',
  clamps: '<path d="M29 55h74v5H29z" class="metal"/><path d="M31 59V22h12v26h9v11zM78 55V30h13v28h-9v13H69v-5l8-4z" class="grip"/><path d="M43 27h15v9H43zm24 5h10v9H67z" class="accent"/>',
  workbench: '<path d="M32 35v35m69-36v36m-69-12h69" class="metal"/><path d="M24 22h83l6 8v8H24z" class="grip"/><path d="M25 30h87m-67 8v19m42-19v19"/>',
  sawhorses: '<path d="m35 31-14 35h11l12-35m7 0 10 32h10L61 31m20 5-10 34h9l11-34m7 0 9 34h10l-9-34" class="metal"/><path d="M24 23h48v10H24zm48 7h44v10H72z" class="grip"/>',
  block: '<path d="m29 49 48-20 24 11v14L52 72 29 61z" class="metal"/><path d="m29 49 23 10 49-19-24-11z" class="accent"/><path d="M52 59v13m-20-15 17 8m10 2 37-14"/>',
  sander: '<ellipse cx="65" cy="62" rx="32" ry="10" class="metal"/><path d="M38 60V44c1-7 6-12 13-12h28c8 0 13 7 13 14v14c-12 8-42 8-54 0z" class="accent"/><path d="M53 34V22h24v12m15 13h12v11H92" class="grip"/><path d="M50 47h7m-7 6h7"/>',
  brush: '<path d="M55 45h19v19l-4 7H53l-3-7z" class="accent"/><path d="M57 45h17v-7h-3V17c0-5-7-5-8 0l-2 21h-4z" class="grip"/><path d="M52 56h21m-16 3v9m7-9v10"/>',
  glasses: '<path d="M24 34h31l9 5 8-5h33l-3 17-8 9H75l-9-9h-5l-9 9H34l-8-8z" class="metal"/><path d="M25 34l-7-7m85 7 8-7M37 51l9-10m34 10 9-10"/>',
  ears: '<path d="M32 52V41a32 32 0 0 1 64 0v11h-8V41a24 24 0 0 0-48 0v11z" class="metal"/><rect x="27" y="46" width="18" height="24" rx="7" class="accent"/><rect x="83" y="46" width="18" height="24" rx="7" class="accent"/>',
  dust: '<path d="m29 44 18-10 12-13 15 13 21 10-8 20-24 7-26-8z" class="metal"/><path d="M30 44 20 40v17l15 4m60-17 13-4v17l-16 4M60 33v23m6-23v23" class="grip"/><rect x="49" y="54" width="27" height="9" rx="4" class="accent"/>',
  extractor: '<path d="M28 51c-14 0-17-7-17-16s5-17 16-17h26l12 9" class="metal"/><rect x="26" y="33" width="59" height="34" rx="10" class="grip"/><path d="M33 34v-6h41v6m11 8h19v10H85" class="accent"/><circle cx="37" cy="68" r="5" class="metal"/><circle cx="73" cy="68" r="5" class="metal"/><path d="M39 46h22m-22 6h17"/>',
  custom: '<path d="M33 35h61v34H33z" class="grip"/><path d="M50 35v-9h26v9M33 47h61" class="metal"/><rect x="57" y="43" width="12" height="11" rx="2" class="accent"/>',
};

export function toolArt(id) {
  const shape = Object.hasOwn(SHAPES, id) ? SHAPES[id] : SHAPES.custom;
  return '<svg class="tool-art" role="presentation" aria-hidden="true" viewBox="0 0 128 85"><g fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">' +
    shape + '</g></svg>';
}

export const shelfIcon = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h18v11H3zM8 9V6a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M3 13h18m-11 1h4"/></svg>';
