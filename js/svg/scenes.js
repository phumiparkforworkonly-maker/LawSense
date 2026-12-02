/* ============================================================
   Thai Law Lab — js/svg/scenes.js
   ระบบเทมเพลตภาพประกอบ (Flat Illustration) สำหรับ Simulator

   renderScene(spec) → SVG string
   spec = { scene, characters:[{id,role,emotion,pose,x,y,scale}], objects:[{id,x,y,scale}], mood }

   คลังทั้งหมดประกาศไว้ใน TLL.svg.LIBRARY เพื่อให้หน้าเอกสาร/เครื่องมือตรวจสอบใช้ได้
   พิกัดใช้ระบบ 0–1000 (แนวนอน) และ 0–560 (แนวตั้ง)
   ============================================================ */
(function () {
  'use strict';
  const TLL = (window.TLL = window.TLL || {});
  const S = (TLL.svg = {});

  const W = 1000, H = 560;

  /* ---------- palette ---------- */
  const C = {
    sky: '#cfe4f5', skyDark: '#1d2b45', skyDusk: '#2c3e5c',
    cloud: '#ffffff',
    wall: '#f2ece1', wallAlt: '#e8dfd0', wallCool: '#e9eef4',
    floor: '#d9cbb4', floorCool: '#cfd6de', floorDark: '#8d8577',
    wood: '#c08a52', woodDark: '#8f6238',
    brick: '#c9826a',
    roof: '#8c5a45',
    green: '#7fae6a', greenDark: '#5b8a4c', leaf: '#8fc07a',
    trunk: '#8a6a4a',
    navy: '#2f5b8a', navyDark: '#22405f', gold: '#d5a451',
    red: '#c96a6a', redDark: '#a94f4f',
    grey: '#b9c0c9', greyDark: '#8b939d', greyLight: '#e6e9ee',
    ink: '#2b3440', inkSoft: '#5b6675',
    skin1: '#f0c9a4', skin2: '#d9a878', skin3: '#a9764d',
    white: '#ffffff',
    screen: '#1e2a3a', screenLight: '#eaf2fb',
  };

  /* ---------- helpers ---------- */
  const n = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function g(inner, attrs) {
    let a = '';
    for (const k in (attrs || {})) if (attrs[k] != null) a += ` ${k}="${attrs[k]}"`;
    return `<g${a}>${inner}</g>`;
  }
  const rect = (x, y, w, h, f, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${extra || ''}/>`;
  const rrect = (x, y, w, h, r, f, extra) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra || ''}/>`;
  const circ = (cx, cy, r, f, extra) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${extra || ''}/>`;
  const ell = (cx, cy, rx, ry, f, extra) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${extra || ''}/>`;
  const poly = (pts, f, extra) => `<polygon points="${pts}" fill="${f}" ${extra || ''}/>`;
  const line = (x1, y1, x2, y2, stroke, w, extra) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" ${extra || ''}/>`;
  const path = (d, f, extra) => `<path d="${d}" fill="${f}" ${extra || ''}/>`;
  const strokePath = (d, stroke, w, extra) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}/>`;
  const label = (x, y, text, size, fill, anchor) =>
    `<text x="${x}" y="${y}" font-family="'Noto Sans Thai','Sarabun',sans-serif" font-size="${size || 15}" font-weight="600" fill="${fill || C.ink}" text-anchor="${anchor || 'middle'}">${esc(text)}</text>`;

  /* ---------- ฉาก ---------- */
  const SCENES = {
    'home-living': { floorY: 452, indoor: true, draw: homeLiving },
    'bedroom': { floorY: 458, indoor: true, draw: bedroom },
    'kitchen': { floorY: 455, indoor: true, draw: kitchen },
    'house-front': { floorY: 470, draw: houseFront },
    'condo': { floorY: 452, indoor: true, draw: condo },
    'shop': { floorY: 455, indoor: true, draw: shop },
    'market': { floorY: 472, draw: market },
    'mall': { floorY: 458, indoor: true, draw: mall },
    'restaurant': { floorY: 456, indoor: true, draw: restaurant },
    'office': { floorY: 452, indoor: true, draw: office },
    'factory': { floorY: 460, indoor: true, draw: factory },
    'warehouse': { floorY: 462, indoor: true, draw: warehouse },
    'farm': { floorY: 468, draw: farm },
    'street': { floorY: 468, draw: street },
    'road': { floorY: 470, draw: road },
    'parking': { floorY: 468, draw: parking },
    'park': { floorY: 470, draw: park },
    'school': { floorY: 470, draw: school },
    'hospital': { floorY: 456, indoor: true, draw: hospital },
    'police': { floorY: 454, indoor: true, draw: policeStation },
    'court': { floorY: 458, indoor: true, draw: court },
    'bank': { floorY: 454, indoor: true, draw: bank },
    'temple': { floorY: 470, draw: temple },
    'chat': { floorY: 452, indoor: true, draw: chatScreen },
    'online-shop': { floorY: 452, indoor: true, draw: onlineShop },
    'social': { floorY: 452, indoor: true, draw: socialFeed },
    'night-street': { floorY: 468, night: true, draw: nightStreet },
  };

  /* --- ฉากในร่ม: ผนัง + พื้น --- */
  function roomBase(wallColor, floorColor) {
    return rect(0, 0, W, 400, wallColor || C.wall) + rect(0, 400, W, 160, floorColor || C.floor) +
      rect(0, 396, W, 8, 'rgba(0,0,0,.07)');
  }
  function window_(x, y, w, h, sky) {
    return rrect(x, y, w, h, 6, sky || C.sky) + rect(x, y, w, 6, C.white) +
      line(x + w / 2, y, x + w / 2, y + h, C.white, 5) + line(x, y + h / 2, x + w, y + h / 2, C.white, 5) +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" stroke="#b9ad97" stroke-width="4"/>`;
  }
  function skyBase(night) {
    return rect(0, 0, W, 400, night ? C.skyDark : C.sky) + rect(0, 400, W, 160, night ? '#3a3f4c' : '#cfd6c8') +
      (night
        ? circ(840, 90, 34, '#f3f0dd') + circ(862, 80, 30, night ? C.skyDark : C.sky)
        : circ(860, 84, 34, '#fdf3d0') + cloud(140, 96, 1) + cloud(420, 70, .8) + cloud(700, 120, .7));
  }
  function cloud(x, y, s) {
    return g(ell(x, y, 46 * s, 24 * s, C.cloud, 'opacity=".92"') + ell(x - 34 * s, y + 8 * s, 30 * s, 17 * s, C.cloud, 'opacity=".92"') + ell(x + 36 * s, y + 9 * s, 32 * s, 16 * s, C.cloud, 'opacity=".92"'), { transform: '' });
  }
  function tree(x, y, s, leafColor) {
    const lc = leafColor || C.leaf;
    return rect(x - 7 * s, y - 62 * s, 14 * s, 62 * s, C.trunk) +
      circ(x, y - 92 * s, 40 * s, lc) + circ(x - 28 * s, y - 72 * s, 28 * s, lc) + circ(x + 28 * s, y - 72 * s, 28 * s, lc);
  }
  function building(x, y, w, h, color, winColor) {
    let out = rect(x, y - h, w, h, color);
    const cols = Math.max(1, Math.floor(w / 46)), rows = Math.max(1, Math.floor(h / 58));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++)
      out += rect(x + 16 + i * (w - 32) / cols, y - h + 22 + j * (h - 34) / rows, Math.min(24, (w - 32) / cols - 12), 20, winColor || '#dfe9f2');
    return out;
  }

  function homeLiving() {
    return roomBase(C.wall, C.floor) +
      window_(80, 90, 190, 150) +
      rrect(560, 90, 300, 190, 10, C.wallAlt) + rect(585, 115, 250, 140, '#2f3b4d') +
      strokePath('M640 205 l40 -34 34 26 40 -46 46 54', '#8fd3a8', 5) + circ(700, 152, 15, '#f4d47a') +
      rrect(120, 330, 330, 92, 16, C.navy) + rrect(120, 300, 330, 46, 14, '#3d6ea3') + rrect(140, 268, 90, 44, 12, '#4a7bab') + rrect(340, 268, 90, 44, 12, '#4a7bab') +
      rect(700, 330, 120, 92, C.wood) + rrect(694, 318, 132, 16, 6, C.woodDark) +
      ell(560, 470, 210, 34, '#cbb79a', 'opacity=".55"') +
      rect(860, 250, 16, 172, C.woodDark) + poly('820,250 900,250 868,196', C.gold);
  }
  function bedroom() {
    return roomBase('#efe7dc', C.floor) +
      window_(620, 92, 180, 140) +
      rrect(110, 300, 400, 130, 10, C.wood) + rrect(110, 268, 400, 44, 10, '#e6ecf3') +
      rrect(130, 244, 120, 40, 14, C.white) + rrect(270, 244, 120, 40, 14, '#dbe6f2') +
      rect(96, 210, 26, 220, C.woodDark) + rrect(540, 150, 150, 10, 4, C.woodDark) +
      rrect(556, 160, 44, 60, 6, C.red) + rrect(614, 160, 44, 60, 6, C.navy) +
      rrect(760, 330, 130, 100, 8, C.wood) + rect(760, 330, 130, 12, C.woodDark);
  }
  function kitchen() {
    return roomBase('#f0ebe0', C.floorCool) +
      rect(60, 210, 560, 190, C.wallAlt) + rect(60, 200, 560, 16, C.woodDark) +
      rect(80, 250, 110, 90, '#dfe6ee') + rect(210, 250, 110, 90, '#dfe6ee') + rect(340, 250, 110, 90, '#dfe6ee') +
      circ(135, 295, 7, C.greyDark) + circ(265, 295, 7, C.greyDark) + circ(395, 295, 7, C.greyDark) +
      rect(660, 250, 190, 150, '#cfd6de') + rect(660, 250, 190, 12, C.greyDark) + circ(755, 330, 16, C.greyDark) +
      window_(700, 90, 180, 110) +
      rect(250, 150, 60, 50, C.greyLight) + circ(280, 175, 14, C.grey);
  }
  function houseFront() {
    return skyBase(false) +
      poly('250,190 500,80 750,190', C.roof) + rect(270, 190, 460, 220, '#efe4d2') +
      rect(450, 260, 100, 150, C.woodDark) + circ(530, 340, 6, C.gold) +
      window_(310, 240, 100, 90) + window_(590, 240, 100, 90) +
      rect(0, 400, W, 20, '#cfc7b6') +
      (function () { let f = ''; for (let x = 20; x < W; x += 60) f += rect(x, 410, 12, 62, '#cbbfa9'); return f + rect(0, 424, W, 10, '#cbbfa9'); })() +
      rect(760, 410, 14, 62, C.woodDark) + rect(860, 410, 14, 62, C.woodDark) + rrect(752, 404, 130, 18, 6, C.woodDark) +
      tree(120, 470, 1.05);
  }
  function condo() {
    return roomBase('#eceff3', C.floorCool) +
      rect(0, 0, 250, 560, '#e2e7ee') + rect(60, 90, 130, 300, '#d3dae3') + circ(176, 240, 7, C.greyDark) +
      label(125, 420, 'ห้อง 8/21', 15, C.inkSoft) +
      window_(330, 90, 200, 160) +
      rrect(600, 300, 300, 130, 10, C.wallAlt) + rect(600, 290, 300, 14, C.woodDark) +
      rrect(640, 200, 220, 90, 8, '#dfe6ee') +
      ell(500, 470, 260, 26, 'rgba(0,0,0,.05)');
  }
  function shop() {
    return roomBase('#f4efe4', C.floorCool) +
      rect(0, 0, W, 62, C.red) + label(W / 2, 42, 'ร้านค้า', 26, C.white) +
      (function () { let s = ''; for (let i = 0; i < 5; i++) s += rrect(70 + i * 190, 90, 150, 240, 8, '#e7ded0') + rrect(80 + i * 190, 104, 130, 62, 5, '#fff') + rrect(80 + i * 190, 178, 130, 62, 5, '#fff') + rrect(80 + i * 190, 252, 130, 62, 5, '#fff'); return s; })() +
      rect(0, 380, W, 76, C.wood) + rect(0, 372, W, 14, C.woodDark) +
      rrect(60, 336, 120, 40, 8, C.greyLight) + rrect(210, 336, 90, 40, 8, C.gold) +
      circ(900, 350, 26, C.greyDark) + rrect(874, 336, 52, 12, 4, C.greyLight);
  }
  function market() {
    return skyBase(false) +
      rect(0, 400, W, 160, '#c9c2b2') +
      (function () {
        let s = ''; const cols = [C.red, C.gold, C.green];
        for (let i = 0; i < 3; i++) {
          const x = 40 + i * 320;
          s += rect(x, 200, 14, 210, C.woodDark) + rect(x + 250, 200, 14, 210, C.woodDark);
          s += poly(`${x - 20},205 ${x + 145},150 ${x + 310},205`, cols[i]);
          for (let k = 0; k < 5; k++) s += poly(`${x - 20 + k * 66},205 ${x - 20 + k * 66 + 33},205 ${x - 20 + k * 66 + 33},224`, k % 2 ? C.white : cols[i], 'opacity=".85"');
          s += rect(x + 20, 330, 230, 18, C.wood) + rect(x + 30, 348, 12, 62, C.woodDark) + rect(x + 228, 348, 12, 62, C.woodDark);
          for (let j = 0; j < 4; j++) s += ell(x + 55 + j * 55, 322, 22, 13, ['#e2804f', '#8fc07a', '#e8c766', '#c96a6a'][j]);
        }
        return s;
      })();
  }
  function mall() {
    return roomBase('#eef1f6', '#dfe4ea') +
      rect(0, 0, W, 70, '#dfe4ea') +
      (function () { let s = ''; for (let i = 0; i < 4; i++) { s += rrect(50 + i * 240, 96, 200, 200, 8, '#ffffff') + rect(50 + i * 240, 96, 200, 34, [C.navy, C.red, C.gold, C.green][i]) + label(150 + i * 240, 120, ['ร้าน A', 'ร้าน B', 'ร้าน C', 'ร้าน D'][i], 17, C.white); } return s; })() +
      rect(0, 330, W, 20, '#cfd6de') +
      strokePath('M380 400 L620 400 L640 500 L360 500 Z', '#c3cad3', 3) + poly('380,400 620,400 640,500 360,500', '#d5dbe2');
  }
  function restaurant() {
    return roomBase('#f5efe3', C.floor) +
      rect(0, 0, W, 58, C.woodDark) + label(W / 2, 38, 'ร้านอาหาร', 24, C.white) +
      (function () { let s = ''; for (let i = 0; i < 3; i++) { const x = 90 + i * 300; s += ell(x + 80, 392, 96, 26, C.wood) + rect(x + 72, 392, 16, 70, C.woodDark) + rrect(x + 8, 330, 44, 66, 8, C.red) + rrect(x + 110, 330, 44, 66, 8, C.navy) + circ(x + 80, 372, 13, C.white); } return s; })() +
      rect(760, 200, 220, 210, C.wallAlt) + rect(760, 190, 220, 14, C.wood) + circ(820, 250, 12, C.gold) + circ(880, 250, 12, C.gold) + circ(940, 250, 12, C.gold);
  }
  function office() {
    return roomBase('#eef1f6', C.floorCool) +
      window_(60, 80, 300, 190) +
      rrect(560, 90, 340, 180, 8, C.white) + `<rect x="560" y="90" width="340" height="180" rx="8" fill="none" stroke="#c6cedb" stroke-width="4"/>` +
      strokePath('M590 230 L650 170 L700 200 L780 130 L860 180', C.navy, 5) + strokePath('M590 240 H860', '#c6cedb', 3) +
      (function () { let s = ''; for (let i = 0; i < 2; i++) { const x = 130 + i * 400; s += rect(x, 350, 300, 16, C.wallAlt) + rect(x + 10, 366, 14, 90, '#c6cedb') + rect(x + 276, 366, 14, 90, '#c6cedb') + rrect(x + 90, 300, 120, 52, 5, '#2f3b4d') + rect(x + 140, 352, 20, 8, '#c6cedb'); } return s; })() +
      rrect(470, 380, 60, 74, 8, C.greyDark);
  }
  function factory() {
    return roomBase('#e7eaef', '#c8cdd4') +
      rect(60, 120, 250, 290, '#cdd3da') + rect(90, 160, 60, 60, '#aab2bc') + rect(180, 160, 60, 60, '#aab2bc') + rect(90, 260, 190, 150, '#b6bdc6') +
      rect(380, 60, 60, 350, '#b6bdc6') + circ(410, 60, 30, '#b6bdc6') +
      rect(500, 200, 440, 210, '#c3cad2') + rect(540, 240, 90, 90, '#9aa3ad') + rect(670, 240, 90, 90, '#9aa3ad') + rect(800, 240, 90, 90, '#9aa3ad') +
      rect(500, 380, 440, 24, C.greyDark) +
      (function () { let s = ''; for (let i = 0; i < 5; i++) s += rrect(520 + i * 84, 344, 56, 40, 5, C.gold); return s; })() +
      poly('60,120 185,60 310,120', '#9aa3ad');
  }
  function warehouse() {
    return roomBase('#e9ebee', '#c9ccd1') +
      (function () {
        let s = '';
        for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
          const x = 60 + c * 240, y = 110 + r * 108;
          s += rect(x, y, 200, 12, C.greyDark) + rrect(x + 16, y - 62, 76, 62, 5, '#c9a06a') + rrect(x + 108, y - 62, 76, 62, 5, '#b98f5c');
        }
        return s + rect(52, 108, 12, 320, C.greyDark) + rect(292, 108, 12, 320, C.greyDark) + rect(532, 108, 12, 320, C.greyDark) + rect(772, 108, 12, 320, C.greyDark);
      })() +
      rrect(430, 350, 130, 90, 8, C.gold) + circ(452, 450, 16, C.inkSoft) + circ(540, 450, 16, C.inkSoft);
  }
  function farm() {
    return skyBase(false) +
      rect(0, 380, W, 180, '#c3b183') +
      (function () { let s = ''; for (let i = 0; i < 7; i++) s += poly(`${-60 + i * 180},560 ${60 + i * 180},380 ${120 + i * 180},380 ${40 + i * 180},560`, i % 2 ? '#b8a576' : '#cbb98c'); return s; })() +
      tree(110, 400, 1) + tree(880, 396, 1.15) +
      rect(620, 250, 200, 130, C.wood) + poly('600,252 720,190 840,252', C.roof) + rect(690, 300, 60, 80, C.woodDark) +
      ell(300, 430, 60, 34, '#8fc07a');
  }
  function street() {
    return skyBase(false) +
      building(30, 400, 200, 260, '#d8cfc0') + building(250, 400, 170, 200, '#cfd6de') + building(680, 400, 220, 290, '#e0d6c6') + building(920, 400, 80, 220, '#cdd3da') +
      rect(0, 400, W, 60, '#c3c8cf') + rect(0, 460, W, 100, '#6f7681') +
      (function () { let s = ''; for (let x = 20; x < W; x += 90) s += rect(x, 506, 46, 8, '#e8e4d8'); return s; })() +
      rect(470, 300, 12, 160, C.greyDark) + circ(476, 286, 20, C.red) +
      rect(60, 412, 90, 48, C.gold) + label(105, 442, 'ป้าย', 15, C.ink);
  }
  function road() {
    return skyBase(false) +
      rect(0, 330, W, 60, '#9aa88f') +
      poly('0,560 380,390 620,390 1000,560', '#6f7681') +
      (function () { let s = ''; for (let i = 0; i < 5; i++) { const t = i / 4; s += poly(`${494 + t * 4},${400 + t * 150} ${506 - t * 4},${400 + t * 150} ${512 + t * 22},${440 + t * 150} ${488 - t * 22},${440 + t * 150}`, '#f0ece0'); } return s; })() +
      tree(110, 372, .85) + tree(880, 372, .9) +
      rect(700, 250, 12, 120, C.greyDark) + rrect(660, 210, 92, 46, 8, '#3b6ea5') + label(706, 240, '60', 22, C.white);
  }
  function parking() {
    return skyBase(false) +
      rect(0, 360, W, 200, '#8b929b') +
      (function () { let s = ''; for (let i = 0; i < 6; i++) s += rect(60 + i * 160, 380, 10, 170, '#e8e4d8'); return s; })() +
      building(40, 360, 260, 200, '#d5d9de') + rect(0, 340, W, 26, '#a7aeb7') +
      rect(700, 250, 12, 120, C.greyDark) + circ(706, 240, 22, '#f6e6b0') +
      label(500, 330, 'P', 30, C.white);
  }
  function park() {
    return skyBase(false) +
      rect(0, 390, W, 170, '#a9c48d') +
      poly('0,560 300,400 420,400 200,560', '#d8cdb4') + poly('1000,560 700,400 580,400 800,560', '#d8cdb4') +
      tree(150, 420, 1.2) + tree(830, 415, 1.05) + tree(620, 400, .8) +
      rrect(380, 400, 200, 16, 6, C.wood) + rrect(380, 430, 200, 16, 6, C.wood) + rect(396, 416, 12, 48, C.woodDark) + rect(552, 416, 12, 48, C.woodDark) +
      circ(500, 300, 26, '#f6e6b0');
  }
  function school() {
    return skyBase(false) +
      rect(140, 180, 720, 230, '#eee6d6') + rect(140, 150, 720, 34, C.red) +
      (function () { let s = ''; for (let i = 0; i < 5; i++) s += rrect(180 + i * 140, 230, 90, 90, 5, '#cfe0ee') + `<rect x="${180 + i * 140}" y="230" width="90" height="90" rx="5" fill="none" stroke="#b9ad97" stroke-width="4"/>`; return s; })() +
      rect(460, 330, 80, 80, C.woodDark) +
      rect(0, 400, W, 160, '#c9c2b2') +
      rect(60, 300, 12, 130, C.greyDark) + poly('72,300 150,320 72,346', C.navy) +
      tree(930, 420, .95);
  }
  function hospital() {
    return roomBase('#f0f4f7', '#dbe2e8') +
      rect(0, 0, W, 62, C.white) + rrect(430, 12, 140, 40, 8, C.red) + strokePath('M480 32h40M500 12v40', C.white, 9) +
      rrect(70, 110, 240, 170, 8, '#e4ebf1') + strokePath('M120 200h60M150 170v60', C.red, 7) + label(230, 176, 'ห้องตรวจ', 17, C.inkSoft) +
      rrect(690, 110, 240, 170, 8, '#e4ebf1') + label(810, 200, 'ห้องยา', 18, C.inkSoft) +
      rrect(390, 300, 220, 120, 10, C.wallAlt) + rrect(410, 330, 180, 30, 8, C.white) +
      rect(0, 396, W, 10, '#c6cedb');
  }
  function policeStation() {
    return roomBase('#eef1f5', C.floorCool) +
      rect(0, 0, W, 62, C.navyDark) + label(W / 2, 42, 'สถานีตำรวจ', 25, C.white) +
      rrect(70, 110, 250, 160, 8, '#dfe6ee') + circ(195, 176, 40, C.navy) + poly('195,140 210,168 240,172 218,194 224,224 195,208 166,224 172,194 150,172 180,168', C.gold) +
      label(195, 250, 'แจ้งความ', 15, C.inkSoft) +
      rrect(680, 110, 250, 160, 8, '#dfe6ee') + (function () { let s = ''; for (let i = 0; i < 5; i++) s += rect(700 + i * 46, 130, 12, 120, '#a8b2be'); return s; })() +
      rect(380, 330, 260, 16, C.wood) + rect(390, 346, 14, 90, C.woodDark) + rect(616, 346, 14, 90, C.woodDark) +
      rrect(440, 288, 130, 44, 6, C.greyLight);
  }
  function court() {
    return roomBase('#f2ede2', '#cfc5b2') +
      (function () { let s = ''; for (let i = 0; i < 4; i++) { const x = 90 + i * 240; s += rect(x, 90, 44, 250, '#e2d9c6') + rrect(x - 12, 78, 68, 20, 6, '#d6ccb6') + rrect(x - 12, 336, 68, 20, 6, '#d6ccb6'); } return s; })() +
      rect(0, 0, W, 60, '#e6dcc8') +
      rrect(330, 200, 340, 150, 10, C.wood) + rect(330, 190, 340, 18, C.woodDark) +
      circ(500, 150, 30, C.gold) + strokePath('M500 120v-16M470 116h60M470 116l-14 26a14 14 0 0 0 28 0zM530 116l-14 26a14 14 0 0 0 28 0z', C.gold, 4) +
      rrect(300, 400, 400, 26, 6, C.woodDark) + rrect(200, 430, 150, 20, 6, C.wood);
  }
  function bank() {
    return roomBase('#eef1f5', C.floorCool) +
      rect(0, 0, W, 62, C.navyDark) + label(W / 2, 42, 'ธนาคาร', 25, C.white) +
      rrect(70, 110, 860, 150, 8, '#dfe6ee') + (function () { let s = ''; for (let i = 0; i < 4; i++) s += rrect(110 + i * 210, 140, 150, 90, 6, '#b9c6d4') + label(185 + i * 210, 194, 'ช่อง ' + (i + 1), 16, C.white); return s; })() +
      rect(60, 300, 880, 22, C.wood) + rect(70, 322, 16, 110, C.woodDark) + rect(914, 322, 16, 110, C.woodDark) +
      rrect(180, 340, 120, 60, 8, C.greyLight) + circ(240, 370, 14, C.gold);
  }
  function temple() {
    return skyBase(false) +
      rect(0, 400, W, 160, '#d8cfba') +
      poly('330,250 500,120 670,250', C.gold) + poly('360,250 500,150 640,250', '#e0b763') + rect(350, 250, 300, 160, '#f0e6d2') +
      rect(470, 320, 60, 90, C.woodDark) +
      poly('500,96 512,124 500,116 488,124', C.gold) +
      rect(140, 300, 130, 110, '#f0e6d2') + poly('130,300 205,246 280,300', C.gold) +
      circ(820, 360, 46, C.gold) + rrect(790, 400, 60, 20, 6, '#d9c9a8') +
      tree(60, 420, .9);
  }
  function nightStreet() {
    return skyBase(true) +
      building(20, 400, 220, 250, '#26344c', '#f0dc9a') + building(280, 400, 180, 190, '#2b3a54', '#f0dc9a') + building(700, 400, 240, 280, '#24324a', '#f0dc9a') +
      rect(0, 400, W, 60, '#3b4354') + rect(0, 460, W, 100, '#2f3543') +
      (function () { let s = ''; for (let x = 20; x < W; x += 90) s += rect(x, 506, 46, 8, '#8a8f9c'); return s; })() +
      rect(500, 250, 12, 210, '#4a5262') + circ(506, 240, 26, '#ffe9a8') + circ(506, 240, 60, '#ffe9a8', 'opacity=".13"') +
      rect(180, 250, 12, 210, '#4a5262') + circ(186, 240, 26, '#ffe9a8') + circ(186, 240, 60, '#ffe9a8', 'opacity=".13"');
  }

  /* --- ฉากหน้าจอ (chat / online-shop / social)
      จัดวางเป็น "ห้อง + จออุปกรณ์ทางด้านขวา" เพื่อให้ตัวละครยืนอยู่ข้างจอได้ --- */
  function screenRoom() {
    return roomBase('#eef1f6', C.floorCool) +
      rrect(50, 330, 400, 18, 6, C.wood) + rect(70, 348, 14, 96, C.woodDark) + rect(416, 348, 14, 96, C.woodDark) +
      rrect(120, 300, 90, 32, 6, C.greyLight) + rrect(250, 288, 120, 44, 6, '#2f3b4d');
  }
  /** แผงจออุปกรณ์: เนื้อหาใน inner ใช้พิกัดท้องถิ่น 0..412 (กว้าง) × 0..404 (สูง) */
  function panel(inner, title) {
    return rrect(516, 22, 452, 512, 28, C.ink) +
      rrect(530, 40, 424, 476, 16, C.white) +
      rrect(692, 28, 140, 11, 5, '#3d4653') +
      rect(530, 40, 424, 54, C.navy) + label(742, 75, title || '', 19, C.white) +
      g(inner, { transform: 'translate(536,102)' });
  }
  function chatScreen() {
    let s = '';
    const msgs = [
      { me: false, t: 'สนใจสินค้าทักได้เลยค่ะ', y: 14 },
      { me: true, t: 'โอนแล้วนะครับ รบกวนส่งด่วน', y: 92 },
      { me: false, t: 'ได้เลยค่ะ ส่งวันนี้', y: 170 },
      { me: true, t: 'ทำไมยังไม่ได้ของครับ?', y: 250 },
      { me: false, t: '(ส่งข้อความไม่ได้)', y: 328, blocked: true },
    ];
    for (const m of msgs) {
      const w = Math.min(280, 46 + m.t.length * 12.5);
      const x = m.me ? 392 - w : 20;
      s += rrect(x, m.y, w, 50, 14, m.blocked ? '#e9edf2' : (m.me ? C.navy : C.screenLight));
      s += label(x + w / 2, m.y + 31, m.t, 14.5, m.me ? C.white : (m.blocked ? '#98a2ae' : C.ink));
    }
    return screenRoom() + panel(s, 'แชท');
  }
  function onlineShop() {
    let s = rrect(20, 10, 180, 168, 10, '#f1f4f8') + rrect(56, 44, 108, 86, 8, '#cdd6e0') + label(110, 92, 'สินค้า', 15, C.inkSoft) +
      rrect(216, 10, 180, 168, 10, '#f1f4f8') + circ(306, 84, 40, C.gold) + label(306, 90, '฿', 27, C.white) +
      label(110, 202, 'สินค้า A', 16, C.ink) + label(110, 226, '฿ 1,290', 15, C.red) +
      label(306, 202, 'สินค้า B', 16, C.ink) + label(306, 226, '฿ 890', 15, C.red) +
      rrect(60, 252, 292, 50, 12, C.red) + label(206, 283, 'หยิบลงตะกร้า', 18, C.white) +
      rrect(60, 316, 292, 32, 10, '#eef1f5') + label(206, 337, 'รีวิว ★★★★☆ (128)', 14, C.inkSoft);
    return screenRoom() + panel(s, 'ร้านค้าออนไลน์');
  }
  function socialFeed() {
    let s = '';
    const posts = [{ y: 8, name: 'ผู้ใช้ A', t: 'ร้านนี้โกงมาก อย่าสั่ง!', like: '2.1K' },
    { y: 196, name: 'ผู้ใช้ B', t: 'ผมสั่งแล้วได้ของปกติครับ', like: '340' }];
    for (const p of posts) {
      s += rrect(16, p.y, 380, 150, 12, '#f7f9fc');
      s += circ(46, p.y + 32, 17, C.navy) + label(76, p.y + 38, p.name, 15, C.ink, 'start');
      s += label(36, p.y + 84, p.t, 15, C.ink, 'start');
      s += poly(`36,${p.y + 112} 44,${p.y + 102} 52,${p.y + 112} 44,${p.y + 122}`, C.red) + label(66, p.y + 122, p.like, 13, C.inkSoft, 'start');
      s += label(330, p.y + 122, 'แชร์', 13, C.inkSoft, 'start');
    }
    return screenRoom() + panel(s, 'โซเชียลมีเดีย');
  }

  /* ---------- วัตถุ ---------- */
  /* แต่ละตัววาดโดยมีจุดอ้างอิงที่ (0,0) = กึ่งกลางล่าง แล้วจึง translate ไปวาง */
  const OBJECTS = {
    money: () => rrect(-46, -30, 92, 44, 5, '#8fbf7a') + rrect(-46, -30, 92, 44, 5, 'none', 'stroke="#6ea15c" stroke-width="3"') + circ(0, -8, 15, '#eaf4e2') + label(0, -2, '฿', 18, '#4c7a3c') + rrect(-56, -18, 22, 20, 3, '#a3cd90') + rrect(34, -18, 22, 20, 3, '#a3cd90'),
    wallet: () => rrect(-40, -30, 80, 52, 8, '#8a5f3c') + rrect(-40, -30, 80, 18, 8, '#a3744c') + circ(24, -6, 7, C.gold) + rrect(-16, -8, 34, 18, 3, '#e8dcc8'),
    phone: () => rrect(-26, -50, 52, 92, 9, C.ink) + rrect(-21, -43, 42, 74, 5, '#4d90d8') + rrect(-8, 25, 16, 4, 2, '#5b6675') + strokePath('M-12 -30h24M-12 -20h16', '#cfe4f8', 3),
    laptop: () => rrect(-58, -46, 116, 70, 6, '#3d4653') + rrect(-50, -38, 100, 54, 3, '#9fc8ee') + poly('-76,24 76,24 62,36 -62,36', '#b9c0c9'),
    tablet: () => rrect(-46, -58, 92, 116, 9, C.ink) + rrect(-38, -48, 76, 92, 4, '#a9cdea'),
    contract: () => rrect(-42, -56, 84, 108, 4, C.white, 'stroke="#c6cedb" stroke-width="3"') + strokePath('M-28 -38h56M-28 -22h56M-28 -6h40M-28 10h56', '#9aa5b3', 4) + circ(20, 32, 14, C.red, 'opacity=".85"') + strokePath('M2 30 l14 6 -6 14', C.red, 3),
    receipt: () => poly('-30,-56 30,-56 30,44 22,36 14,44 6,36 -2,44 -10,36 -18,44 -26,36 -30,44', C.white) + `<polygon points="-30,-56 30,-56 30,44 22,36 14,44 6,36 -2,44 -10,36 -18,44 -26,36 -30,44" fill="none" stroke="#c6cedb" stroke-width="3"/>` + strokePath('M-18 -34h36M-18 -18h36M-18 -2h24', '#9aa5b3', 3),
    'credit-card': () => rrect(-52, -34, 104, 66, 8, '#3b5f8f') + rect(-52, -18, 104, 14, '#22405f') + rrect(-40, 8, 26, 18, 3, C.gold) + label(24, 22, '••••', 15, '#cfe0f2'),
    car: () => rrect(-118, -50, 236, 56, 14, '#c96a6a') + poly('-70,-50 -46,-92 46,-92 74,-50', '#d88383') + rrect(-58, -84, 46, 34, 5, '#cfe4f5') + rrect(4, -84, 46, 34, 5, '#cfe4f5') + circ(-66, 8, 24, C.ink) + circ(-66, 8, 11, C.grey) + circ(66, 8, 24, C.ink) + circ(66, 8, 11, C.grey) + rrect(96, -38, 22, 12, 4, '#f6e6b0'),
    motorbike: () => circ(-64, 4, 34, C.ink) + circ(-64, 4, 15, C.grey) + circ(64, 4, 34, C.ink) + circ(64, 4, 15, C.grey) + poly('-64,-6 0,-30 64,-6 40,-30 -30,-30', '#3b6ea5') + rrect(-30, -56, 66, 22, 8, '#3b6ea5') + strokePath('M28 -56 L48 -78', C.ink, 7),
    bicycle: () => circ(-58, 6, 32, 'none', 'stroke="#5b6675" stroke-width="6"') + circ(58, 6, 32, 'none', 'stroke="#5b6675" stroke-width="6"') + strokePath('M-58 6 L-14 -34 L34 -34 L58 6 M-14 -34 L6 6 L34 -34 M-24 -46h20', '#5b6675', 6),
    helmet: () => path('M-42 12 A42 42 0 0 1 42 12 Z', '#3b6ea5') + rrect(-46, 8, 92, 16, 8, '#2c4f7c') + rrect(-10, -18, 44, 26, 6, '#cfe4f5', 'opacity=".8"'),
    bag: () => rrect(-40, -34, 80, 68, 10, '#a3744c') + strokePath('M-20 -34 v-12 a20 20 0 0 1 40 0 v12', '#7d5735', 7) + rect(-40, -12, 80, 8, '#8a5f3c'),
    box: () => rrect(-46, -44, 92, 82, 5, '#c9a06a') + rect(-46, -14, 92, 12, '#b98f5c') + strokePath('M0 -44 V38', '#b98f5c', 5) + rrect(-22, -10, 44, 20, 3, '#e8dcc8'),
    parcel: () => rrect(-42, -34, 84, 66, 5, '#d8c39a') + strokePath('M-42 0 H42 M0 -34 V32', '#c2a97c', 6) + rrect(-16, -12, 32, 24, 2, C.red, 'opacity=".8"'),
    jewelry: () => circ(0, 14, 34, 'none', 'stroke="#e0b763" stroke-width="9"') + poly('-14,-24 0,-44 14,-24 0,-8', '#7fc7e8') + poly('-14,-24 14,-24 0,-8', '#a9dcf2'),
    gold: () => poly('-40,10 -26,-16 26,-16 40,10', '#e0b763') + poly('-40,10 40,10 30,24 -30,24', '#c99b3f') + poly('-26,-16 26,-16 20,-26 -20,-26', '#f0d191'),
    watch: () => circ(0, 0, 30, '#e8eef4', 'stroke="#8b939d" stroke-width="6"') + strokePath('M0 -16 V0 L12 8', C.ink, 4) + rrect(-14, -50, 28, 22, 5, '#8a5f3c') + rrect(-14, 28, 28, 22, 5, '#8a5f3c'),
    'land-title': () => rrect(-48, -58, 96, 116, 4, '#e8dcc8', 'stroke="#c2a97c" stroke-width="3"') + rect(-48, -58, 96, 26, '#c0392b') + label(0, -40, 'โฉนด', 15, C.white) + strokePath('M-32 -16h64M-32 2h64M-32 20h44', '#a9977a', 4) + circ(24, 42, 13, '#c0392b', 'opacity=".8"'),
    key: () => circ(-16, 0, 20, 'none', 'stroke="#c9a227" stroke-width="8"') + rect(2, -5, 48, 10, '#c9a227') + rect(34, 5, 8, 16, '#c9a227') + rect(46, 5, 8, 12, '#c9a227'),
    lock: () => rrect(-30, -6, 60, 54, 8, '#c9a227') + strokePath('M-16 -6 v-16 a16 16 0 0 1 32 0 v16', '#8b939d', 9) + circ(0, 20, 8, '#7d6318') + rect(-4, 20, 8, 16, '#7d6318'),
    fence: () => (function () { let s = ''; for (let i = -2; i <= 2; i++) s += poly(`${i * 40 - 10},40 ${i * 40},-40 ${i * 40 + 10},40`, '#cbbfa9'); return s + rect(-92, -12, 184, 12, '#cbbfa9') + rect(-92, 16, 184, 12, '#cbbfa9'); })(),
    gate: () => rrect(-84, -70, 168, 110, 6, '#8a6a4a') + strokePath('M-84 -14 H84 M-42 -70 V40 M0 -70 V40 M42 -70 V40', '#6f5539', 6) + circ(58, -14, 8, C.gold),
    wall: () => (function () { let s = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) s += rrect(-84 + c * 42 + (r % 2 ? 21 : 0), -70 + r * 28, 38, 24, 3, r % 2 ? '#c9826a' : '#d2907a'); return s; })(),
    sign: () => rect(-6, -60, 12, 100, C.greyDark) + rrect(-70, -108, 140, 56, 8, C.white, 'stroke="#c6cedb" stroke-width="4"') + strokePath('M-46 -80h92', C.red, 8),
    camera: () => rrect(-40, -26, 80, 54, 8, C.ink) + circ(0, 0, 20, '#4d90d8') + circ(0, 0, 9, '#cfe4f8') + rrect(-14, -38, 28, 14, 4, C.greyDark),
    cctv: () => poly('-56,-20 34,-44 44,-6 -46,18', C.greyDark) + rrect(30, -30, 34, 40, 6, C.ink) + circ(52, -10, 9, '#7fd8a0') + strokePath('M-56 -20 L-72 40', C.greyDark, 8),
    scale: () => strokePath('M0 40 V-50 M-56 -30 H56 M-56 -30 l-22 40 a22 22 0 0 0 44 0z M56 -30 l-22 40 a22 22 0 0 0 44 0z M-26 40 H26', C.gold, 5) + circ(0, -56, 9, C.gold),
    gavel: () => rrect(-14, -50, 28, 60, 6, C.wood) + rrect(-40, -76, 80, 30, 8, C.woodDark) + ell(0, 26, 46, 12, C.woodDark),
    book: () => rrect(-50, -38, 100, 74, 5, '#3b6ea5') + rect(-50, -38, 100, 12, '#2c4f7c') + rect(-40, -22, 80, 50, C.white) + strokePath('M0 -22 V28 M-30 -8h20M10 -8h20', '#c6cedb', 3),
    'rice-sack': () => path('M-40 34 C-52 -6 -30 -40 0 -40 C30 -40 52 -6 40 34 Z', '#d8c39a') + rrect(-16, -52, 32, 18, 5, '#c2a97c') + label(0, 6, 'ข้าว', 16, '#8a7448'),
    tv: () => rrect(-88, -56, 176, 106, 8, C.ink) + rrect(-78, -46, 156, 82, 4, '#4d90d8') + rect(-20, 50, 40, 12, C.greyDark) + rect(-52, 60, 104, 10, C.greyDark),
    fridge: () => rrect(-52, -96, 104, 190, 10, '#e6e9ee', 'stroke="#c6cedb" stroke-width="4"') + rect(-52, -28, 104, 6, '#c6cedb') + rect(32, -76, 8, 30, C.greyDark) + rect(32, -14, 8, 30, C.greyDark),
    dog: () => ell(0, 6, 54, 30, '#c9a06a') + circ(52, -22, 26, '#d8b183') + poly('36,-40 44,-64 58,-44', '#b98f5c') + poly('62,-44 78,-62 80,-38', '#b98f5c') + circ(62, -26, 4, C.ink) + circ(72, -14, 5, C.ink) + strokePath('M-52 -4 C-76 -14 -80 12 -62 20', '#c9a06a', 12) + rect(-30, 30, 10, 20, '#b98f5c') + rect(16, 30, 10, 20, '#b98f5c'),
    cat: () => ell(0, 10, 44, 28, '#9aa3ad') + circ(44, -18, 24, '#a8b2be') + poly('28,-32 34,-56 50,-38', '#9aa3ad') + poly('52,-38 68,-54 62,-30', '#9aa3ad') + circ(38, -22, 4, '#4caf7d') + circ(54, -22, 4, '#4caf7d') + strokePath('M-42 6 C-72 4 -74 -26 -56 -30', '#9aa3ad', 11),
    tree: () => tree(0, 0, 1),
    impact: () => poly('0,-64 16,-24 58,-34 30,-4 62,20 22,20 26,60 0,32 -26,60 -22,20 -62,20 -30,-4 -58,-34 -16,-24', C.red, 'opacity=".85"') + label(0, 8, '!', 34, C.white),
    warning: () => poly('0,-56 56,40 -56,40', '#e8b64c') + `<polygon points="0,-56 56,40 -56,40" fill="none" stroke="#c9992f" stroke-width="4"/>` + rect(-6, -26, 12, 40, C.ink) + circ(0, 26, 7, C.ink),
    heart: () => path('M0 34 C-52 -4 -40 -50 -14 -50 C-4 -50 0 -42 0 -36 C0 -42 4 -50 14 -50 C40 -50 52 -4 0 34 Z', C.red),
    question: () => circ(0, 0, 46, '#e8eef4', 'stroke="#9aa5b3" stroke-width="4"') + label(0, 16, '?', 46, C.navy),
    'chat-bubble': () => rrect(-56, -40, 112, 68, 16, C.white, 'stroke="#c6cedb" stroke-width="4"') + poly('-20,28 -4,28 -22,52', C.white) + strokePath('M-34 -18h68M-34 0h48', '#c6cedb', 5),
    like: () => strokePath('M-8 -6 v34 h-24 v-34z', '#3b6ea5', 3) + path('M-8 -6 c0 -18 4 -30 14 -30 c8 0 10 8 8 16 h18 c10 0 14 8 10 16 l-10 22 c-2 6 -6 10 -14 10 h-26', '#3b6ea5') + `<path d="M-8 -6 c0 -18 4 -30 14 -30 c8 0 10 8 8 16 h18 c10 0 14 8 10 16 l-10 22 c-2 6 -6 10 -14 10 h-26 z" fill="#3b6ea5"/>`,
    share: () => circ(-32, 0, 16, C.navy) + circ(32, -32, 16, C.navy) + circ(32, 32, 16, C.navy) + strokePath('M-18 -8 L18 -26 M-18 8 L18 26', C.navy, 5),
    cart: () => strokePath('M-56 -34 h14 l14 56 h56', C.ink, 6) + poly('-32,-16 56,-16 46,20 -22,20', '#9aa5b3') + circ(-14, 36, 10, C.ink) + circ(38, 36, 10, C.ink),
    'price-tag': () => poly('-46,-24 12,-24 46,10 12,44 -46,44', C.gold) + circ(-28, 10, 8, C.white) + label(4, 18, '฿', 26, C.ink),
    briefcase: () => rrect(-56, -30, 112, 74, 8, '#5b4632') + rect(-56, -6, 112, 10, '#4a382a') + strokePath('M-20 -30 v-12 a20 20 0 0 1 40 0 v12', '#4a382a', 7) + rrect(-10, -12, 20, 22, 4, C.gold),
    tools: () => strokePath('M-40 30 L20 -30', C.greyDark, 12) + circ(28, -38, 16, C.greyDark) + poly('-46,36 -30,20 -20,30 -36,46', C.red) + strokePath('M40 30 L-14 -18', '#c9a227', 9),
    bandage: () => rrect(-56, -20, 112, 40, 20, '#f0c9a4', 'stroke="#d9a878" stroke-width="3"') + rrect(-20, -20, 40, 40, 6, '#fdf6ee') + circ(-8, -6, 3, '#d9a878') + circ(8, -6, 3, '#d9a878') + circ(-8, 8, 3, '#d9a878') + circ(8, 8, 3, '#d9a878'),
    crutch: () => strokePath('M-20 -60 L-20 40 M20 -60 L20 40 M-34 -60 H-6 M6 -60 H34 M-26 40 H-14 M14 40 H26', '#9aa5b3', 8) + strokePath('M-20 -14 H20', '#9aa5b3', 6),
    wheelchair: () => circ(-16, 16, 40, 'none', 'stroke="#5b6675" stroke-width="7"') + circ(48, 26, 18, 'none', 'stroke="#5b6675" stroke-width="6"') + strokePath('M-16 -34 v40 h48 l16 20 M-16 -34 h-24 M20 -6 h44', '#5b6675', 7) + rrect(-40, -50, 26, 20, 5, C.red),
    umbrella: () => path('M-64 0 A64 52 0 0 1 64 0 Z', '#3b6ea5') + poly('-64,0 -32,0 -48,-14', '#2c4f7c') + poly('0,0 32,0 16,-14', '#2c4f7c') + strokePath('M0 0 V48 a12 12 0 0 0 22 0', C.ink, 5),
    clock: () => circ(0, 0, 46, C.white, 'stroke="#5b6675" stroke-width="6"') + strokePath('M0 -26 V0 L20 12', C.ink, 5) + circ(0, 0, 5, C.red),
    envelope: () => rrect(-56, -36, 112, 72, 6, C.white, 'stroke="#c6cedb" stroke-width="4"') + poly('-56,-36 0,10 56,-36', 'none', 'stroke="#c6cedb" stroke-width="4"') + `<polyline points="-56,-36 0,10 56,-36" fill="none" stroke="#9aa5b3" stroke-width="4"/>`,
    stamp: () => rrect(-34, -46, 68, 40, 6, C.woodDark) + rrect(-26, -6, 52, 26, 4, '#c0392b') + circ(0, -60, 12, C.wood),
    flag: () => rect(-4, -70, 8, 130, C.greyDark) + poly('4,-70 78,-52 4,-32', C.red) + poly('4,-52 78,-52 4,-32', C.white, 'opacity=".25"'),
    brick: () => rrect(-44, -26, 88, 52, 5, '#c9826a') + strokePath('M-44 0 H44 M0 -26 V0 M-22 0 V26 M22 0 V26', '#a8675380', 4),
  };

  /* ---------- ตัวละคร ---------- */
  const ROLE_STYLE = {
    'police': { shirt: '#2f4a72', pants: '#24385a', accent: '#c9a227', cap: '#24385a', capBadge: true },
    'judge': { shirt: '#2b2f36', pants: '#2b2f36', accent: C.white, robe: true },
    'lawyer': { shirt: '#33404f', pants: '#2b3543', accent: '#8c2f39', tie: true },
    'official': { shirt: '#4a5a6b', pants: '#3b4959', accent: C.white, tie: true },
    'boss': { shirt: '#2b3543', pants: '#222b36', accent: '#8c2f39', tie: true },
    'seller': { shirt: '#3f7d6a', pants: '#4a5568', accent: C.white, apron: true },
    'buyer': { shirt: '#4a7bab', pants: '#5b6675', accent: C.white },
    'worker': { shirt: '#c98a2f', pants: '#4a5568', accent: '#e8e2d4', helmet: '#e8c34a' },
    'doctor': { shirt: C.white, pants: '#7fa8c9', accent: '#3b6ea5', coat: true },
    'teacher': { shirt: '#7a5b8f', pants: '#4a4458', accent: C.white, glasses: true },
    'security': { shirt: '#3d4a5c', pants: '#2e3846', accent: '#c9a227', cap: '#2e3846' },
    'delivery': { shirt: '#c9553d', pants: '#4a5568', accent: C.white, cap: '#c9553d', vest: true },
    'hooded': { shirt: '#4a5262', pants: '#3a4150', accent: '#2b3140', hood: true },
  };
  const SKIN_BY_ID = {
    'man-old': C.skin2, 'woman-old': C.skin2, 'man-mid': C.skin1, 'woman-mid': C.skin3,
    'man-young': C.skin3, 'woman-young': C.skin1, 'boy': C.skin1, 'girl': C.skin2,
  };
  const HAIR = { young: '#2f2a26', mid: '#3d3730', old: '#b9b3aa' };
  const GENDER_F = new Set(['woman-young', 'woman-mid', 'woman-old', 'girl']);
  const SMALL = new Set(['boy', 'girl']);

  /** วาดตัวละคร 1 คน — (x,y) คือตำแหน่งเท้า */
  function person(x, y, o) {
    o = o || {};
    const id = o.id || 'man-mid';
    const st = ROLE_STYLE[id] || {};
    const skin = o.skin || SKIN_BY_ID[id] || C.skin1;
    const hair = o.hair || (id.indexOf('old') > 0 ? HAIR.old : (id.indexOf('young') > 0 || SMALL.has(id) ? HAIR.young : HAIR.mid));
    const female = GENDER_F.has(id) || st.female;
    const scale = n(o.scale, SMALL.has(id) ? .72 : 1) * n(o.globalScale, 1);
    const emo = o.emotion || 'neutral';
    const pose = o.pose || 'stand';
    const flip = o.flip ? -1 : 1;

    // เสื้อ/กางเกง
    const shirt = st.shirt || (female ? '#c9748f' : '#4a7bab');
    const pants = st.pants || (female ? '#5b6675' : '#3f4a5a');

    const lean = pose === 'run' ? 10 : (pose === 'walk' ? 4 : 0);
    let s = '';

    /* --- ขา --- */
    const legSpread = pose === 'walk' ? 20 : (pose === 'run' ? 34 : 9);
    const legTop = -92, legBot = -6;
    if (pose === 'sit') {
      s += rrect(-30, -96, 26, 60, 9, pants) + rrect(-30, -50, 62, 24, 9, pants) + rrect(-8, -96, 26, 60, 9, pants) + rrect(-8, -50, 62, 24, 9, pants);
    } else {
      s += rrect(-legSpread - 11, legTop, 22, legBot - legTop + 6, 9, pants) + rrect(legSpread - 11, legTop, 22, legBot - legTop + 6, 9, pants);
      s += rrect(-legSpread - 15, legBot - 2, 30, 14, 6, '#2b3140') + rrect(legSpread - 15, legBot - 2, 30, 14, 6, '#2b3140');
    }

    /* --- ลำตัว --- */
    const bodyTop = -186;
    s += rrect(-34, bodyTop, 68, 100, 20, shirt);
    if (st.tie) s += poly('-8,' + (bodyTop + 8) + ' 8,' + (bodyTop + 8) + ' 4,' + (bodyTop + 52) + ' -4,' + (bodyTop + 52), st.accent) + poly('-9,' + (bodyTop + 4) + ' 9,' + (bodyTop + 4) + ' 0,' + (bodyTop + 20), st.accent);
    if (st.robe) s += poly('-40,' + bodyTop + ' 40,' + bodyTop + ' 46,' + (bodyTop + 130) + ' -46,' + (bodyTop + 130), st.shirt) + rrect(-16, bodyTop + 4, 32, 22, 6, C.white);
    if (st.apron) s += rrect(-26, bodyTop + 26, 52, 70, 8, st.accent) + strokePath(`M-26 ${bodyTop + 30} L-34 ${bodyTop + 12} M26 ${bodyTop + 30} L34 ${bodyTop + 12}`, '#b9c0c9', 4);
    if (st.coat) s += poly('-40,' + bodyTop + ' -14,' + bodyTop + ' -18,' + (bodyTop + 104) + ' -44,' + (bodyTop + 100), C.white) + poly('40,' + bodyTop + ' 14,' + bodyTop + ' 18,' + (bodyTop + 104) + ' 44,' + (bodyTop + 100), C.white);
    if (st.vest) s += rrect(-30, bodyTop + 10, 60, 62, 8, st.accent, 'opacity=".9"') + strokePath(`M0 ${bodyTop + 10} V ${bodyTop + 72}`, '#8b939d', 3);
    if (st.hood) s += path(`M-36 ${bodyTop + 6} C-36 ${bodyTop - 30} 36 ${bodyTop - 30} 36 ${bodyTop + 6} L36 ${bodyTop + 40} L-36 ${bodyTop + 40} Z`, st.shirt);

    /* --- แขน --- */
    const shoulderY = bodyTop + 16;
    const armColor = st.coat || st.robe ? (st.coat ? C.white : st.shirt) : shirt;
    if (pose === 'point') {
      s += strokePath(`M-32 ${shoulderY} L-46 ${shoulderY + 62}`, armColor, 20) + circ(-46, shoulderY + 68, 11, skin);
      s += strokePath(`M32 ${shoulderY} L84 ${shoulderY - 8}`, armColor, 20) + circ(92, shoulderY - 10, 11, skin);
    } else if (pose === 'arms-crossed') {
      s += strokePath(`M-32 ${shoulderY} L14 ${shoulderY + 40}`, armColor, 20) + strokePath(`M32 ${shoulderY} L-14 ${shoulderY + 40}`, armColor, 20) + circ(14, shoulderY + 44, 11, skin) + circ(-14, shoulderY + 44, 11, skin);
    } else if (pose === 'run') {
      s += strokePath(`M-30 ${shoulderY} L-70 ${shoulderY + 26}`, armColor, 20) + circ(-76, shoulderY + 30, 11, skin);
      s += strokePath(`M30 ${shoulderY} L64 ${shoulderY - 26}`, armColor, 20) + circ(70, shoulderY - 30, 11, skin);
    } else if (pose === 'walk') {
      s += strokePath(`M-31 ${shoulderY} L-44 ${shoulderY + 60}`, armColor, 19) + circ(-45, shoulderY + 66, 11, skin);
      s += strokePath(`M31 ${shoulderY} L46 ${shoulderY + 56}`, armColor, 19) + circ(48, shoulderY + 62, 11, skin);
    } else if (pose === 'sit') {
      s += strokePath(`M-31 ${shoulderY} L-40 ${shoulderY + 54}`, armColor, 19) + circ(-41, shoulderY + 60, 11, skin);
      s += strokePath(`M31 ${shoulderY} L44 ${shoulderY + 44}`, armColor, 19) + circ(46, shoulderY + 50, 11, skin);
    } else {
      s += strokePath(`M-31 ${shoulderY} L-38 ${shoulderY + 68}`, armColor, 19) + circ(-39, shoulderY + 74, 11, skin);
      s += strokePath(`M31 ${shoulderY} L38 ${shoulderY + 68}`, armColor, 19) + circ(39, shoulderY + 74, 11, skin);
    }

    /* --- ผม (หลังศีรษะ) --- */
    const headY = bodyTop - 36;
    if (female) s += path(`M-34 ${headY + 6} C-40 ${headY - 44} 40 ${headY - 44} 34 ${headY + 6} L36 ${headY + 54} L18 ${headY + 46} L18 ${headY - 8} L-18 ${headY - 8} L-18 ${headY + 46} L-36 ${headY + 54} Z`, hair);
    else if (!st.hood) s += path(`M-30 ${headY - 6} C-28 ${headY - 40} 28 ${headY - 40} 30 ${headY - 6} L30 ${headY + 2} C18 ${headY - 14} -18 ${headY - 14} -30 ${headY + 2} Z`, hair);

    /* --- ศีรษะ --- */
    s += circ(0, headY, 32, skin);
    /* หู */
    s += circ(-32, headY + 3, 7, skin) + circ(32, headY + 3, 7, skin);

    /* หมวก / hood */
    if (st.helmet) s += path(`M-34 ${headY - 8} A34 30 0 0 1 34 ${headY - 8} Z`, st.helmet) + rrect(-40, headY - 12, 80, 10, 5, st.helmet);
    else if (st.cap) s += path(`M-32 ${headY - 8} A32 28 0 0 1 32 ${headY - 8} Z`, st.cap) + rrect(4, headY - 14, 46, 11, 5, st.cap) + (st.capBadge ? circ(0, headY - 24, 7, st.accent) : '');
    else if (st.hood) s += path(`M-40 ${headY + 14} C-46 ${headY - 48} 46 ${headY - 48} 40 ${headY + 14} C26 ${headY - 6} -26 ${headY - 6} -40 ${headY + 14} Z`, st.shirt);

    /* --- หน้า --- */
    if (!st.hood) {
      const eyeY = headY + 2;
      if (emo === 'happy') {
        s += strokePath(`M-18 ${eyeY} q6 -8 12 0`, C.ink, 3.4) + strokePath(`M6 ${eyeY} q6 -8 12 0`, C.ink, 3.4);
        s += strokePath(`M-11 ${eyeY + 16} q11 12 22 0`, C.ink, 3.4);
      } else if (emo === 'sad') {
        s += circ(-12, eyeY, 4, C.ink) + circ(12, eyeY, 4, C.ink);
        s += strokePath(`M-11 ${eyeY + 20} q11 -10 22 0`, C.ink, 3.4);
        s += strokePath('M-20 ' + (eyeY - 10) + ' l10 5 M20 ' + (eyeY - 10) + ' l-10 5', C.ink, 3);
        s += strokePath(`M-24 ${eyeY + 8} q-6 10 2 16`, '#7fb6e8', 4);
      } else if (emo === 'angry') {
        s += circ(-12, eyeY, 4.4, C.ink) + circ(12, eyeY, 4.4, C.ink);
        s += strokePath(`M-22 ${eyeY - 12} l14 6 M22 ${eyeY - 12} l-14 6`, C.ink, 4);
        s += strokePath(`M-11 ${eyeY + 19} q11 -8 22 0`, C.ink, 3.4);
      } else if (emo === 'surprised') {
        s += circ(-12, eyeY, 5.6, C.white, 'stroke="' + C.ink + '" stroke-width="2.6"') + circ(-12, eyeY, 2.6, C.ink);
        s += circ(12, eyeY, 5.6, C.white, 'stroke="' + C.ink + '" stroke-width="2.6"') + circ(12, eyeY, 2.6, C.ink);
        s += ell(0, eyeY + 19, 7, 9, C.ink);
      } else if (emo === 'worried') {
        s += circ(-12, eyeY, 4, C.ink) + circ(12, eyeY, 4, C.ink);
        s += strokePath(`M-20 ${eyeY - 11} l11 3 M20 ${eyeY - 11} l-11 3`, C.ink, 3);
        s += strokePath(`M-11 ${eyeY + 19} q6 -6 11 0 q5 6 11 0`, C.ink, 3.2);
      } else if (emo === 'thinking') {
        s += circ(-12, eyeY - 2, 4, C.ink) + circ(12, eyeY - 2, 4, C.ink);
        s += strokePath(`M-8 ${eyeY + 18} q8 5 17 -2`, C.ink, 3.2);
      } else if (emo === 'pointing') {
        s += circ(-12, eyeY, 4, C.ink) + circ(12, eyeY, 4, C.ink);
        s += strokePath(`M-10 ${eyeY + 17} h20`, C.ink, 3.4);
      } else {
        s += circ(-12, eyeY, 4, C.ink) + circ(12, eyeY, 4, C.ink);
        s += strokePath(`M-9 ${eyeY + 17} q9 7 18 0`, C.ink, 3.2);
      }
      if (st.glasses) s += circ(-13, eyeY, 10, 'none', 'stroke="#4a5568" stroke-width="3"') + circ(13, eyeY, 10, 'none', 'stroke="#4a5568" stroke-width="3"') + strokePath(`M-3 ${eyeY} h6`, '#4a5568', 3);
    } else {
      // hooded: เงาใบหน้า ไม่แสดงลักษณะเฉพาะ (เคารพหลักไม่ชี้ตัวบุคคล)
      s += ell(0, headY + 6, 22, 24, '#22283380') + circ(-9, headY + 2, 3, '#d8dde6') + circ(9, headY + 2, 3, '#d8dde6');
    }

    const inner = g(s, { transform: `translate(${x},${y}) scale(${(scale * flip).toFixed(3)},${scale.toFixed(3)}) translate(${lean},0)` });
    return inner;
  }

  /* ---------- ประกอบฉาก ---------- */
  /**
   * @param {object} spec { scene, characters, objects, mood }
   * @param {object} opt  { width, showLabels, anim }
   * @returns {string} SVG markup
   */
  S.renderScene = function (spec, opt) {
    opt = opt || {};
    spec = spec || {};
    const key = SCENES[spec.scene] ? spec.scene : 'street';
    const sc = SCENES[key];
    const night = spec.mood === 'night' || sc.night;
    const tense = spec.mood === 'tense';

    let body = '';
    try { body = sc.draw(night); } catch (e) { body = roomBase(); }

    // ม่านสีตาม mood
    if (night && !sc.night) body += rect(0, 0, W, H, '#0d1b2e', 'opacity=".42"');
    if (tense) body += rect(0, 0, W, H, '#7a2b2b', 'opacity=".13"');

    // วัตถุ (หลังตัวละครบางตัวได้ — ใส่วัตถุก่อนเพื่อให้ตัวละครเด่น)
    const objs = spec.objects || [];
    for (const o of objs) {
      const draw = OBJECTS[o.id];
      if (!draw) continue;
      const ox = clamp(n(o.x, 500), -100, W + 100);
      const oy = clamp(n(o.y, Math.min(sc.floorY, 470)), 40, H + 40);
      const os = n(o.scale, 1);
      let inner = '';
      try { inner = draw(); } catch (e) { continue; }
      body += ell(ox, oy + 6, 46 * os, 9 * os, '#000', 'opacity=".10"') +
        g(inner, { transform: `translate(${ox},${oy}) scale(${os.toFixed(2)})` });
    }

    // ตัวละคร
    const chars = spec.characters || [];
    chars.forEach((c, i) => {
      if (!c || !CHARACTERS.has(c.id)) return;
      const cx = clamp(n(c.x, 170 + i * 200), 40, W - 40);
      const cy = clamp(n(c.y, sc.floorY), 200, H - 10);
      const cs = n(c.scale, 1);
      body += ell(cx, cy + 4, 40 * cs, 9 * cs, '#000', 'opacity=".13"');
      body += person(cx, cy, Object.assign({}, c, { scale: cs, globalScale: 1 }));
      if (opt.showLabels !== false && c.role) {
        const w = Math.max(56, c.role.length * 13 + 22);
        body += rrect(cx - w / 2, cy + 16, w, 26, 13, 'rgba(20,26,36,.80)') + label(cx, cy + 34, c.role, 14, '#fff');
      }
    });

    const uid = 'sc' + Math.random().toString(36).slice(2, 8);
    return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(spec.ariaLabel || spec.caption || 'ภาพจำลองเหตุการณ์')}" preserveAspectRatio="xMidYMid meet" style="display:block;width:100%;height:auto">
<defs><linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset="1" stop-color="#000" stop-opacity=".06"/></linearGradient></defs>
${body}
<rect x="0" y="0" width="${W}" height="${H}" fill="url(#${uid}g)" pointer-events="none"/>
</svg>`;
  };

  /** ภาพย่อสำหรับการ์ด — วาดเฉพาะฉาก + ตัวละคร 1-2 ตัว ไม่มีป้ายชื่อ */
  S.renderThumb = function (spec) {
    const s = Object.assign({}, spec, { characters: (spec.characters || []).slice(0, 3), objects: (spec.objects || []).slice(0, 3) });
    return S.renderScene(s, { showLabels: false });
  };

  const CHARACTERS = new Set(Object.keys({
    'man-young': 1, 'man-mid': 1, 'man-old': 1, 'woman-young': 1, 'woman-mid': 1, 'woman-old': 1,
    boy: 1, girl: 1, police: 1, judge: 1, lawyer: 1, seller: 1, buyer: 1, boss: 1, worker: 1,
    doctor: 1, teacher: 1, security: 1, delivery: 1, official: 1, hooded: 1,
  }));

  S.LIBRARY = {
    scenes: Object.keys(SCENES),
    sceneLabels: {
      'home-living': 'ห้องนั่งเล่นในบ้าน', bedroom: 'ห้องนอน', kitchen: 'ห้องครัว', 'house-front': 'หน้าบ้าน/รั้วบ้าน',
      condo: 'ห้องเช่า/คอนโด', shop: 'ร้านค้า', market: 'ตลาด', mall: 'ห้างสรรพสินค้า', restaurant: 'ร้านอาหาร',
      office: 'สำนักงาน', factory: 'โรงงาน', warehouse: 'โกดัง', farm: 'ไร่/นา', street: 'ทางเท้า/ถนนในเมือง',
      road: 'ถนนใหญ่', parking: 'ลานจอดรถ', park: 'สวนสาธารณะ', school: 'โรงเรียน', hospital: 'โรงพยาบาล',
      police: 'สถานีตำรวจ', court: 'ศาล', bank: 'ธนาคาร', temple: 'วัด', chat: 'หน้าจอแชท',
      'online-shop': 'หน้าจอร้านค้าออนไลน์', social: 'หน้าจอโซเชียลมีเดีย', 'night-street': 'ถนนตอนกลางคืน',
    },
    characters: [...CHARACTERS],
    characterLabels: {
      'man-young': 'ชายหนุ่ม', 'man-mid': 'ชายวัยกลางคน', 'man-old': 'ชายสูงวัย',
      'woman-young': 'หญิงสาว', 'woman-mid': 'หญิงวัยกลางคน', 'woman-old': 'หญิงสูงวัย',
      boy: 'เด็กชาย', girl: 'เด็กหญิง', police: 'ตำรวจ', judge: 'ผู้พิพากษา', lawyer: 'ทนายความ',
      seller: 'ผู้ขาย', buyer: 'ผู้ซื้อ', boss: 'นายจ้าง', worker: 'ลูกจ้าง/คนงาน', doctor: 'แพทย์',
      teacher: 'ครู/อาจารย์', security: 'รปภ.', delivery: 'พนักงานส่งของ', official: 'เจ้าหน้าที่',
      hooded: 'บุคคลไม่เปิดเผยตัว',
    },
    objects: Object.keys(OBJECTS),
    objectLabels: {
      money: 'เงินสด', wallet: 'กระเป๋าสตางค์', phone: 'โทรศัพท์', laptop: 'แล็ปท็อป', tablet: 'แท็บเล็ต',
      contract: 'สัญญา', receipt: 'ใบเสร็จ', 'credit-card': 'บัตรเครดิต', car: 'รถยนต์', motorbike: 'รถจักรยานยนต์',
      bicycle: 'จักรยาน', helmet: 'หมวกกันน็อก', bag: 'กระเป๋า', box: 'ลัง', parcel: 'พัสดุ', jewelry: 'เครื่องประดับ',
      gold: 'ทองคำ', watch: 'นาฬิกา', 'land-title': 'โฉนดที่ดิน', key: 'กุญแจ', lock: 'กุญแจล็อก', fence: 'รั้ว',
      gate: 'ประตูรั้ว', wall: 'กำแพงอิฐ', sign: 'ป้าย', camera: 'กล้อง', cctv: 'กล้องวงจรปิด', scale: 'ตราชู',
      gavel: 'ค้อนศาล', book: 'หนังสือ', 'rice-sack': 'กระสอบข้าว', tv: 'โทรทัศน์', fridge: 'ตู้เย็น', dog: 'สุนัข',
      cat: 'แมว', tree: 'ต้นไม้', impact: 'สัญลักษณ์แรงกระแทก', warning: 'ป้ายเตือน', heart: 'หัวใจ',
      question: 'เครื่องหมายคำถาม', 'chat-bubble': 'กล่องข้อความ', like: 'ถูกใจ', share: 'แชร์', cart: 'ตะกร้าสินค้า',
      'price-tag': 'ป้ายราคา', briefcase: 'กระเป๋าทำงาน', tools: 'เครื่องมือ', bandage: 'ผ้าปิดแผล', crutch: 'ไม้เท้า',
      wheelchair: 'รถเข็น', umbrella: 'ร่ม', clock: 'นาฬิกา', envelope: 'ซองจดหมาย', stamp: 'ตรายาง', flag: 'ธง',
      brick: 'อิฐ',
    },
    emotions: ['neutral', 'happy', 'angry', 'sad', 'surprised', 'worried', 'pointing', 'thinking'],
    poses: ['stand', 'walk', 'sit', 'point', 'arms-crossed', 'run'],
    moods: ['day', 'night', 'indoor', 'tense'],
  };
})();
