// 街区里用的单色图形（时段、地点、菜单）。画面上尽量不出现字，所以全部用图形表示。
export type Glyph = 'dusk' | 'night' | 'rain' | 'festival' | 'house' | 'bed' | 'roof' | 'konbini' | 'park' | 'shrine' | 'river' | 'subway' | 'bus' | 'shotengai' | 'beach' | 'arcade' | 'backstage' | 'terminus' | 'town'
  | 'map' | 'phones' | 'gear' | 'door' | 'play' | 'album' | 'coin' | 'run' | 'panda' | 'menu' | 'ticket' | 'close' | 'dove' | 'clinic' | 'lab' | 'lens' | 'flame';
const P: Record<Glyph, string> = {
  dusk: '<circle cx="32" cy="36" r="12"/><path d="M4 48h56v5H4zM12 57h40v4H12z"/><path d="M32 8v10M10 16l7 8M54 16l-7 8M4 36h9M51 36h9" stroke="C" stroke-width="5" stroke-linecap="round"/>',
  night: '<path d="M42 6a27 27 0 1 0 16 38A24 24 0 0 1 42 6z"/><path d="M50 12l2.4 5.6L58 20l-5.6 2.4L50 28l-2.4-5.6L42 20l5.600-2.400z"/>',
  rain: '<path d="M32 6C14 6 5 19 5 32c5-5 12-5 16 0 4-5 18-5 22 0 4-5 11-5 16 0C59 19 50 6 32 6z"/><path d="M32 30v20a6 6 0 0 1-12 0" fill="none" stroke="C" stroke-width="5" stroke-linecap="round"/>',
  festival: '<path d="M22 6h20v6H22zM22 52h20v6H22z"/><path d="M18 14h28c8 8 8 28 0 36H18c-8-8-8-28 0-36z"/><path d="M12 24h40M12 32h40M12 40h40" stroke="K" stroke-width="2.500"/>',
  house: '<path d="M32 6L4 30h8v26h16V40h9v16h15V30h8z"/>',
  bed: '<path d="M4 14h6v18h48a4 4 0 0 1 4 4v16h-7v-7H10v7H4z"/><path d="M14 20h16v9H14z"/>',
  roof: '<path d="M4 14h56v4H4z"/><path d="M12 18l8 0 2 5 4 0-3 10-3-2v21H8V31l-3 2-3-10 5 0z"/><path d="M34 18h20l4 34H30z"/>',
  konbini: '<path d="M6 8h52v14H6z"/><path d="M8 26h48v30H38V34H26v22H8z"/><path d="M12 12h40v3H12zM12 17h40v2H12z" fill="K"/>',
  park: '<circle cx="20" cy="20" r="14"/><path d="M17 30h6v28h-6z"/><path d="M34 26l4-4 20 0 4 4M40 24l-8 34M58 24l6 34" stroke="C" stroke-width="4" fill="none"/><path d="M46 24v20h9V24M44 44h13v5H44z" stroke="C" stroke-width="2"/>',
  shrine: '<path d="M2 8c20 5 40 5 60 0v8c-20 3-40 3-60 0z"/><path d="M8 24h48v6H8zM14 14h7v46h-7zM43 14h7v46h-7zM29 16h6v10h-6z"/>',
  river: '<path d="M2 20c8-8 14-8 20 0s12 8 20 0 14-8 20 0M2 36c8-8 14-8 20 0s12 8 20 0 14-8 20 0M2 52c8-8 14-8 20 0s12 8 20 0 14-8 20 0" fill="none" stroke="C" stroke-width="6.500" stroke-linecap="round"/>',
  subway: '<path d="M14 6h36a6 6 0 0 1 6 6v32a6 6 0 0 1-6 6l6 10h-8l-5-8H21l-5 8H8l6-10a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z"/><path d="M14 14h16v14H14zM34 14h16v14H34z" fill="K"/><circle cx="18" cy="39" r="4" fill="K"/><circle cx="46" cy="39" r="4" fill="K"/>',
  bus: '<path d="M8 8h48a4 4 0 0 1 4 4v38h-6v6h-9v-6H19v6h-9v-6H4V12a4 4 0 0 1 4-4z"/><path d="M10 14h44v16H10z" fill="K"/><circle cx="15" cy="41" r="4" fill="K"/><circle cx="49" cy="41" r="4" fill="K"/>',
  shotengai: '<path d="M4 24C10 8 54 8 60 24v6H4z"/><path d="M8 34h20v24H8zM36 34h20v24H36z"/><path d="M16 30c0-6 0-12 2-16M32 30V12M48 30c0-6 0-12-2-16" stroke="K" stroke-width="3" fill="none"/>',
  beach: '<path d="M32 10C18 10 9 20 8 32l49-13C52 13 42 10 32 10z"/><path d="M33 26l7 28" stroke="C" stroke-width="5"/><path d="M2 54c7-6 12-6 18 0s11 6 18 0 12-6 24 0v7H2z"/>',
  arcade: '<circle cx="20" cy="14" r="9"/><path d="M17 20h6v22h-6zM4 42h56v14H4z"/><circle cx="42" cy="36" r="5"/><circle cx="54" cy="36" r="5"/>',
  backstage: '<path d="M22 6h20v28a10 10 0 0 1-20 0z"/><path d="M14 30a18 18 0 0 0 36 0M32 48v10M20 59h24" fill="none" stroke="C" stroke-width="5" stroke-linecap="round"/>',
  terminus: '<path d="M10 6h44v36H10z"/><path d="M16 12h32v24H16z" fill="K"/><path d="M24 20l16 8M40 20l-16 8" stroke="C" stroke-width="4"/><path d="M28 42h8v16h-8z"/>',
  town: '<path d="M2 30l14-12 14 12v28H2zM34 14l14-10 14 10v44H34z"/><path d="M10 38h10v10H10zM42 20h12v8H42zM42 34h12v8H42z" fill="K"/>',
  map: '<path d="M4 14l18-8 20 8 18-8v44l-18 8-20-8-18 8z"/><path d="M22 6v44M42 14v44" stroke="K" stroke-width="3"/>',
  phones: '<path d="M8 38v-4a24 24 0 0 1 48 0v4" fill="none" stroke="C" stroke-width="6"/><path d="M4 36h14v22H10a6 6 0 0 1-6-6zM46 36h14v16a6 6 0 0 1-6 6h-8z"/>',
  gear: '<path d="M6 44h12v14H6zM26 28h12v30H26zM46 10h12v48H46z"/>',
  door: '<path d="M10 4h36v56H10z"/><circle cx="38" cy="33" r="3.500" fill="K"/><path d="M50 30h12M56 23l7 7-7 7" stroke="C" stroke-width="4" fill="none"/>',
  play: '<path d="M14 6l42 26-42 26z"/>',
  album: '<path d="M8 6h48v52H8z"/><path d="M14 12h36v28H14z" fill="K"/><path d="M18 36l9-13 7 9 5-5 7 9z"/>',
  coin: '<circle cx="32" cy="34" r="25"/><circle cx="13" cy="13" r="9"/><circle cx="51" cy="13" r="9"/><ellipse cx="22" cy="32" rx="6" ry="8" fill="K"/><ellipse cx="42" cy="32" rx="6" ry="8" fill="K"/><circle cx="32" cy="45" r="3.500" fill="K"/>',
  run: '<circle cx="40" cy="9" r="7"/><path d="M36 18l-14 4-8 12M34 20l-4 18 14 8-2 14M30 38l-8 10-14 2M38 24l8 8 10-2" fill="none" stroke="C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  panda: '<circle cx="32" cy="36" r="24"/><circle cx="12" cy="14" r="10"/><circle cx="52" cy="14" r="10"/>',
  menu: '<path d="M6 12l52-3v9L6 21zM6 29l46-2v9L6 38zM6 46l52-3v9L6 55z"/>',
  ticket: '<path d="M4 16h56v10a6 6 0 0 0 0 12v10H4V38a6 6 0 0 0 0-12z"/><path d="M42 18v28" stroke="K" stroke-width="3" stroke-dasharray="4 4"/>',
  close: '<path d="M12 12l40 40M52 12L12 52" stroke="C" stroke-width="9" stroke-linecap="round"/>',
  dove: '<path d="M6 22l22 6c2-10 8-16 16-16 6 0 10 3 12 8l7 3-7 3c0 16-10 26-24 26-12 0-18-6-21-14L4 40l10-4z"/><circle cx="46" cy="20" r="2.600" fill="K"/><path d="M28 52v8M36 52v8" stroke="C" stroke-width="3.500"/>',
  clinic: '<path d="M23 4h18v19h19v18H41v19H23V41H4V23h19z"/><path d="M18 28l11 3c1-5 4-8 8-8 3 0 5 1.500 6 4l4 1.500-4 1.500c0 8-5 13-12 13-6 0-9-3-10.500-7L17 37l5-2z" fill="K"/>',
  lab: '<path d="M22 4h20v6h-3v14l17 28a6 6 0 0 1-5 9H13a6 6 0 0 1-5-9l17-28V10h-3z"/><path d="M20 42h24l6 10H14z" fill="K"/><circle cx="28" cy="48" r="3"/><circle cx="38" cy="47" r="2"/>',
  lens: '<path d="M41 39l19 19" stroke="C" stroke-width="10" stroke-linecap="round"/><circle cx="25" cy="25" r="21"/><circle cx="25" cy="25" r="14" fill="K"/><path d="M16 25l7 2c1-4 3-6 6-6 2 0 4 1 5 3l3 1-3 1c0 5-3 9-8 9-4 0-6-2-7-5z"/>',
  flame: '<path d="M34 3c3 12 18 18 18 36a20 20 0 0 1-40 0c0-9 5-13 8-20 3 3 5 6 5 10 6-6 10-14 9-26z"/><path d="M33 34c2 6 8 8 8 14a9 9 0 0 1-18 0c0-6 7-8 10-14z" fill="K"/>',
};
/** c：图形颜色；k：镂空颜色 */
export const glyph = (g: Glyph, c = '#fff6e6', k = '#1c1530', size?: number) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" ${size ? `width="${size}" height="${size}"` : ''} fill="${c}" stroke="none">${P[g].replace(/"C"/g, `"${c}"`).replace(/"K"/g, `"${k}"`)}</svg>`;
const cache = new Map<string, HTMLImageElement>();
export function glyphImg(g: Glyph, c = '#fff6e6', k = '#1c1530') { const id = g + c + k; let i = cache.get(id); if (!i) { i = new Image(); i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(glyph(g, c, k, 256)); cache.set(id, i); } return i; }
