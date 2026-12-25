import { Img } from './pixel.mjs';

const brown = ['#3a2410', '#5a3a1a', '#7a5428', '#a07438'];
const gold = ['#8a5a10', '#c08a20', '#f2cc4a', '#fff0a0'];
const red = ['#6a1018', '#b02a2a', '#e8483a', '#ff9a8a'];
const green = ['#1c4a2a', '#2e7a37', '#4ea845', '#92d85c'];
const white = ['#8c90a8', '#c4c8d8', '#eceef4', '#ffffff'];

const make = (fn) => { const t = new Img(16, 16); fn(t); return t.outline(0.7); };

export const items = {
  coconut: make((t) => { t.ball(8, 9, 5, 5, brown); t.set(6, 7, '#1a1010'); t.set(9, 7, '#1a1010'); t.set(8, 9, '#1a1010'); }),
  pineapple: make((t) => {
    t.ball(8, 10, 4, 5, gold);
    for (let y = 6; y < 15; y += 2) for (let x = 4 + (y % 4 ? 1 : 0); x < 13; x += 2) if (t.alpha(x, y)) t.set(x, y, gold[0]);
    for (const [x, y] of [[8, 1], [6, 2], [10, 2], [7, 3], [9, 3], [5, 4], [11, 4], [8, 4]]) t.set(x, y, green[x % 2 ? 2 : 3]);
  }),
  litchi: make((t) => { t.ball(6, 10, 3, 3, red); t.ball(10, 10, 3, 3, red); t.ball(8, 7, 3, 3, red); t.line(8, 4, 10, 2, green[1]); }),
  mango: make((t) => { t.ball(8, 9, 5, 4, ['#8a4a10', '#d88a20', '#f2c24a', '#ffe48a']); t.ball(6, 8, 2, 2, ['#2e7a37', '#4ea845', '#92d85c', '#c4f08a']); }),
  banana_bunch: make((t) => { for (const dx of [-3, 0, 3]) for (let y = 4; y < 13; y++) t.set(8 + dx + Math.round((y - 8) ** 2 / 10), y, y < 6 ? green[2] : gold[y % 3 ? 2 : 3]); }),
  fish: make((t) => { t.ball(7, 8, 5, 3, ['#1c4a7a', '#2c7bd0', '#86c0f0', '#e0f4ff']); t.line(12, 8, 15, 5, '#2c7bd0'); t.line(12, 8, 15, 11, '#2c7bd0'); t.set(4, 7, '#1a1010'); }),
  shell: make((t) => { for (let a = 0; a <= 8; a++) t.line(8, 13, 8 + Math.cos(Math.PI + (a / 8) * Math.PI) * 6, 13 + Math.sin(Math.PI + (a / 8) * Math.PI) * 7, a % 2 ? '#ffb6d2' : '#ee74a8'); }),
  pearl: make((t) => { t.ball(8, 9, 4, 4, white); }),
  dholl_puri: make((t) => { t.ball(8, 9, 6, 4, ['#a8742a', '#d8a440', '#f2cc66', '#fff0b0']); for (const [x, y] of [[6, 8], [9, 10], [11, 8]]) t.set(x, y, '#c0802a'); t.line(3, 10, 13, 10, '#c08a20'); }),
  tea_leaf: make((t) => { t.ball(8, 8, 3, 6, green); t.line(8, 3, 8, 14, green[3]); }),
  vanilla: make((t) => { t.line(4, 13, 12, 3, '#3a2010'); t.line(5, 13, 13, 3, '#5a3a1a'); }),
  sugar_cane: make((t) => { for (const x of [5, 9]) for (let y = 2; y < 15; y++) t.set(x, y, y % 4 ? '#a9d05a' : '#4f7a2a'), t.set(x + 1, y, y % 4 ? '#79a83a' : '#4f7a2a'); }),
  herbal_tea: make((t) => { t.rect(6, 2, 4, 3, '#a26a3c'); t.ball(8, 10, 4, 5, ['#1c4a2a', '#3a8a4a', '#6cc06a', '#d0f8d0']); t.set(6, 8, '#ffffff'); }),
  rupee_coin: make((t) => { t.ball(8, 8, 5, 5, gold); t.rect(7, 6, 2, 5, gold[0]); }),
  key: make((t) => { t.ball(5, 6, 3, 3, gold); t.set(5, 6, '#000000', 0); t.line(7, 8, 13, 14, gold[2]); t.set(11, 13, gold[1]); t.set(12, 11, gold[1]); }),
  map_scroll: make((t) => { t.rect(3, 4, 10, 8, (x, y) => ((x + y) % 5 ? '#efd49a' : '#c2935a')); t.rect(2, 3, 2, 10, '#a07438'); t.rect(12, 3, 2, 10, '#a07438'); t.set(7, 7, red[2]); }),
  letter: make((t) => { t.rect(2, 4, 12, 9, white[2]); t.line(2, 4, 8, 9, white[0]); t.line(13, 4, 8, 9, white[0]); t.set(8, 9, red[2]); }),
  bus_ticket: make((t) => { t.rect(3, 4, 10, 8, (x, y) => (x % 3 === 0 && y === 4 ? '#ffffff' : '#f2cc66')); t.rect(5, 6, 6, 1, '#2c56a0'); t.rect(5, 9, 4, 1, '#2c56a0'); }),
  bicycle_bell: make((t) => { t.ball(8, 9, 4, 3, ['#4a5060', '#7a8294', '#c0c8d6', '#ffffff']); t.rect(7, 4, 2, 3, '#4a5060'); }),
  radio_recorder: make((t) => { t.rect(2, 5, 12, 8, (x, y) => (y === 5 ? '#5a6474' : '#2a2e38')); t.ball(5, 9, 2, 2, white); t.ball(11, 9, 2, 2, white); t.rect(4, 2, 1, 3, '#7a8294'); }),
  chest: make((t) => { t.rect(2, 6, 12, 8, (x, y) => (y === 6 || y === 9 ? '#4b2c1c' : '#a26a3c')); t.rect(7, 8, 2, 3, gold[2]); }),
  chest_open: make((t) => { t.rect(2, 3, 12, 4, '#77482a'); t.rect(2, 8, 12, 6, (x, y) => (y === 8 ? gold[3] : '#a26a3c')); t.ball(8, 8, 3, 1, gold); }),
  alouda: make((t) => { t.rect(5, 3, 6, 11, (x, y) => (y < 5 ? '#ffffff' : x === 5 ? '#f6b6c8' : '#ee74a8')); t.rect(9, 1, 1, 5, '#2c7bd0'); }),
  gateau_piment: make((t) => { for (const [x, y] of [[6, 7], [10, 8], [8, 11]]) t.ball(x, y, 3, 3, ['#6a3a10', '#a8662a', '#d89a4a', '#f2c88a']); }),
};
