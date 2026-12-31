// Creation only. The resulting HTML is the sole editable document.
import { readFile, writeFile } from 'node:fs/promises';
import { guideHTML } from './document-guide.mjs';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const name = /^[a-zA-Z_][\w-]*$/;
const pair = value => Array.isArray(value) && value.length === 2 &&
  [...value].every(n => Number.isFinite(n) && n >= 0);

function layout(grid, [width, height]) {
  if (grid === false) return null;
  if (!grid || typeof grid !== 'object' || Array.isArray(grid)) throw new Error('grid must be an object or false');
  for (const key of Object.keys(grid))
    if (!['columns', 'rows', 'margin', 'gutter'].includes(key)) throw new Error(`Unknown grid option: ${key}`);
  const { columns = 24, rows = 16, margin = [0, 0], gutter = [0, 0] } = grid;
  if (![columns, rows].every(n => Number.isInteger(n) && n > 0) || !pair(margin) || !pair(gutter))
    throw new Error('Invalid grid dimensions, margin or gutter');
  const [mx, my] = margin, [gx, gy] = gutter;
  if (2 * mx + (columns - 1) * gx >= width || 2 * my + (rows - 1) * gy >= height)
    throw new Error('Grid has no room for positive tracks');
  const tracks = count => `repeat(${count},minmax(0,1fr))`;
  return { columns, rows, style: `display:grid;grid-template-columns:${tracks(columns)};grid-template-rows:${tracks(rows)};padding:${my}px ${mx}px;gap:${gy}px ${gx}px` };
}

function placement(grid, box, id) {
  if (!grid) {
    if (box !== undefined) throw new Error(`${id}: placement requires a direct child of a grid page`);
    return '';
  }
  if (!Array.isArray(box) || box.length !== 4 || ![...box].every(Number.isInteger))
    throw new Error(`${id}: expected [x,y,width,height] in grid units`);
  const [x, y, w, h] = box;
  if (x < 0 || y < 0 || w < 1 || h < 1 || x + w > grid.columns || y + h > grid.rows)
    throw new Error(`${id}: outside grid`);
  return ` style="grid-column:${x + 1}/span ${w};grid-row:${y + 1}/span ${h}"`;
}

// Only accept the appropriate factory results, never arbitrary callbacks.
const elementRenderers = new WeakSet();
const pageRenderers = new WeakSet();

function render(children, parent, ids, grid) {
  if (!Array.isArray(children)) throw new Error(`${parent}: expected an array of children`);
  return Array.from(children, child => {
    if (!elementRenderers.has(child)) throw new Error(`${parent}: expected an element, call your component function first`);
    return child(parent, ids, grid);
  }).join('\n');
}

function element(key, tag, content, box, extraClass = '') {
  const make = (parent, ids, grid) => {
    const names = key.trim().split(/\s+/);
    if (!names.every(n => name.test(n))) throw new Error(`Invalid element key: ${key}`);
    const id = parent + '-' + names[0];
    if (ids.has(id) || id.length > 256) throw new Error(`Duplicate or oversized element ID: ${id}`);
    ids.add(id);
    const attrs = `data-el="${id}" class="${names.join(' ')}${extraClass}"${placement(grid, box, id)}`;
    if (tag === 'img') return `<img ${attrs} src="${escape(content.src)}" alt="${escape(content.alt)}">`;
    const body = tag === 'div' ? render(content, id, ids, null) : content;
    return `<${tag} ${attrs}>${body}</${tag}>`;
  };
  elementRenderers.add(make);
  return make;
}

export function text(key, value, box, tag = 'p') {
  if (!['string', 'number'].includes(typeof value)) throw new Error(`${key}: expected text or a number`);
  if (!/^(p|h[1-6]|span)$/.test(tag)) throw new Error('Unsupported text tag');
  return element(key, tag, escape(value).replace(/\r\n?|\n/g, '<br>'), box);
}
export function image(key, src, box, alt = '') {
  if (typeof src !== 'string' || !src.trim()) throw new Error('Missing image source');
  return element(key, 'img', { src, alt }, box);
}
export const row = (key, children, box) => element(key, 'div', children, box, ' ds-row');
export const stack = (key, children, box) => element(key, 'div', children, box, ' ds-stack');
export const group = (key, children, box) => element(key, 'div', children, box);

export function page(title, children, { className = '', grid } = {}) {
  const make = (id, ids, defaults, size, frame = '') => {
    if (typeof title !== 'string' || !title.trim()) throw new Error(`${id}: missing page title`);
    const g = layout(grid === undefined ? defaults : grid, size);
    const style = frame + (g?.style || '');
    const attrs = style ? ` style="${style}"` : '';
    return `<section data-artboard="${id}" data-title="${escape(title)}" data-mode="flow" class="${escape(('page ' + className).trim())}"${attrs}>
${render(children, id, ids, g)}
</section>`;
  };
  pageRenderers.add(make);
  return make;
}

// Existing documents need an explicit frame, including when their CSS is ID-specific.
export function renderInsertedPage(make, id, ids, [width, height]) {
  if (!pageRenderers.has(make)) throw new Error('Expected page(...) for inserted content');
  if (![width, height].every(n => Number.isInteger(n) && n >= 1 && n <= 4096))
    throw new Error('Invalid inherited page size');
  const frame = `width:${width}px;height:${height}px;box-sizing:border-box;position:relative;overflow:hidden;flex-shrink:0;`;
  return make(id, ids, false, [width, height], frame);
}

export async function createDeck(file, { title, pages, size = [1280, 720], grid = false, tokens = {}, css = '', lang = 'zh-CN' }) {
  if (!/\.html?$/i.test(file) || !title || !Array.isArray(pages) || !pages.length)
    throw new Error('Expected a new HTML path, title and non-empty pages');
  if (!pair(size) || !size.every(n => Number.isInteger(n) && n >= 1 && n <= 4096))
    throw new Error('Invalid canvas size, expected two integer pixels in 1–4096');
  const vars = Object.entries(tokens).map(([key, value]) => {
    if (!name.test(key) || /[{};]/.test(value)) throw new Error(`Invalid design token: ${key}`);
    return `--${key}:${value};`;
  }).join('\n');
  if (/<\/style/i.test(vars + css)) throw new Error('Unexpected style closing tag');
  const ids = new Set();
  const boards = Array.from(pages, (make, i) => {
    if (!pageRenderers.has(make)) throw new Error(`pages[${i}]: expected page(...)`);
    return make('p' + (i + 1), ids, grid, size);
  });
  const editor = await readFile(new URL('./editor.js', import.meta.url), 'utf8');
  const html = `<!DOCTYPE html>
<html lang="${escape(lang)}"><head><meta charset="utf-8">${guideHTML}
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title>
<style data-design>:root{${vars}}</style>
<style>
body{margin:0;background:#e9e9ec;font-family:var(--font,system-ui,sans-serif);color:var(--text,#222)}
[data-stage]{display:flex;flex-direction:column;align-items:center;gap:40px;padding:40px 0}
[data-artboard]{position:relative;box-sizing:border-box;flex-shrink:0;width:${size[0]}px;height:${size[1]}px;background:var(--bg,white);overflow:hidden}
[data-el]{box-sizing:border-box;min-width:0;min-height:0;margin:0}
:where([data-artboard]>:is(h1,h2,h3,h4,h5,h6,p,span)){align-self:start}
:where(img[data-el]){display:block;width:100%;height:100%;object-fit:cover}
:where(.ds-row,.ds-stack){display:flex}
:where(.ds-stack){flex-direction:column}
${css}
</style></head><body>
<main data-stage data-page-seq="${pages.length}" data-element-seq="${ids.size}">
${boards.join('\n')}
</main>
<script data-editor>${editor}</script>
</body></html>`;
  await writeFile(file, html, { flag: 'wx', mode: 0o600 });
}
