// Generates the GymLog pixel-art logo (SVG + PNG icons) without dependencies.
// Run: npm run icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const PALETTE = {
  '.': null, //        transparent
  K: '#000000', //     outline
  S: '#fcbcb0', //     skin
  D: '#c87858', //     skin shadow
  H: '#503000', //     hair
  T: '#d82800', //     tank top
  P: '#0058f8', //     shorts
  W: '#ffffff', //     shine
};
const BG = '#1d1d3b';

// Left half (12 cols) of a 24x24 athlete doing a double-biceps pose; mirrored to the right.
const LEFT = [
  '............',
  '.KKKK.......',
  'KSSSSK......',
  'KSWSSK......',
  'KSSSSK...KKK',
  '.KSSK...KHHH',
  '.KSSK...KHHH',
  '.KSSK.KKKSSS',
  '.KSSKKSWKSKS',
  '.KSSKSSSKSSS',
  '.KSSSSSSKKSS',
  '.KSDSSSSSKSS',
  '..KDDSSSSSKS',
  '..KKDDSSSSKT',
  '....KKKSSKTT',
  '.......KSKTT',
  '.......KTTTT',
  '........KTTT',
  '........KTTT',
  '........KPPP',
  '........KPPP',
  '........KPPK',
  '........KSSK',
  '........KKKK',
];
const FIGURE = LEFT.map((row) => row + [...row].reverse().join(''));

function grid(size, offset) {
  const g = Array.from({ length: size }, () => Array(size).fill(BG));
  FIGURE.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (PALETTE[c]) g[y + offset][x + offset] = PALETTE[c];
    }),
  );
  return g;
}

function svg(g) {
  const n = g.length;
  let rects = '';
  g.forEach((row, y) => row.forEach((c, x) => (rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges">${rects}</svg>\n`;
}

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(g, px) {
  const n = g.length;
  const raw = Buffer.alloc(px * (px * 3 + 1));
  for (let y = 0; y < px; y++) {
    raw[y * (px * 3 + 1)] = 0;
    for (let x = 0; x < px; x++) {
      const hex = g[Math.floor((y * n) / px)][Math.floor((x * n) / px)];
      const i = y * (px * 3 + 1) + 1 + x * 3;
      raw[i] = parseInt(hex.slice(1, 3), 16);
      raw[i + 1] = parseInt(hex.slice(3, 5), 16);
      raw[i + 2] = parseInt(hex.slice(5, 7), 16);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(px, 0);
  ihdr.writeUInt32BE(px, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const normal = grid(32, 4); //   figure fills 75%
const maskable = grid(40, 8); // figure inside the 80% safe zone

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/favicon.svg', svg(normal));
writeFileSync('public/icons/logo.svg', svg(normal));
writeFileSync('public/icons/icon-192.png', png(normal, 192));
writeFileSync('public/icons/icon-512.png', png(normal, 512));
writeFileSync('public/icons/icon-maskable-512.png', png(maskable, 512));
writeFileSync('public/apple-touch-icon.png', png(normal, 180));
console.log('Icons written.');
