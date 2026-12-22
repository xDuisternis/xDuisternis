// Genera iconos y pantalla de carga a partir de un único trazado vectorial propio (yelmo corintio).
import sharp from 'sharp';
const half = [[340, 120, 392, 180, 392, 268], [393, 300, 391, 330, 386, 352], [378, 392, 356, 424, 326, 448], [310, 458, 292, 450, 288, 434]];
const inner = 'L290 332 L298 315 C320 316 348 304 356 272 C338 257 304 256 283 271 L269 290 L265 350 L256 364';
const mir = (s) => s.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${512 - Number(x)} ${y}`);
const side = `M256 120 ${half.map((c) => `C${c[0]} ${c[1]} ${c[2]} ${c[3]} ${c[4]} ${c[5]}`).join(' ')} ${inner} Z`;
const crest = 'M128 206 C126 104 184 38 256 38 C328 38 386 104 384 206 C366 138 316 102 256 102 C196 102 146 138 128 206 Z';
export const HELMET = [side, mir(side), crest];
const g = (fill, scale) => `<g transform="translate(256 256) scale(${scale}) translate(-256 -244)" fill="${fill}">${HELMET.map((d) => `<path d="${d}"/>`).join('')}</g>`;
const defs = '<defs><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9C68B"/><stop offset=".55" stop-color="#C28D50"/><stop offset="1" stop-color="#8A5A2B"/></linearGradient><radialGradient id="k" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#1F1D1B"/><stop offset="1" stop-color="#0B0B0C"/></radialGradient></defs>';
const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 512 512">${defs}${body}</svg>`);
const out = (body, size, file) => sharp(svg(body)).resize(size, size).png().toFile(`assets/${file}`);
await Promise.all([
  out(`<rect width="512" height="512" fill="url(#k)"/>${g('url(#b)', 0.86)}`, 1024, 'icon.png'),
  out(g('url(#b)', 0.62), 1024, 'android-icon-foreground.png'), out('<rect width="512" height="512" fill="url(#k)"/>', 1024, 'android-icon-background.png'),
  out(g('#fff', 0.62), 1024, 'android-icon-monochrome.png'), out(g('url(#b)', 0.95), 512, 'splash-icon.png'), out(g('#fff', 1.05), 96, 'notification-icon.png'), out(g('url(#b)', 1.05), 64, 'favicon.png'),
]);
