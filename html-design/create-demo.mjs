// Run from the repository with a NEW output path. No editor service needed.
import { readFile } from 'node:fs/promises';
import { createDeck, page, row, stack, text, image } from './create.mjs';

const assets = {};
for (const name of ['bear', 'bricks', 'digital']) {
  const url = new URL('../demos/assets/' + name + '.jpg', import.meta.url);
  assets[name] = 'data:image/jpeg;base64,' + await readFile(url, 'base64');
}

// Reuse only while authoring. Each instance is independently editable.
function header(number, box) {
  return row('header', [text('series', '玩具观察手册'), text('index', 'TOY STUDIES     /     0' + number)], box);
}
function footer(label, box) {
  return row('footer', [text('chapter', label), text('mark', 'DOM SLIDES     +     03 OBJECTS')], box);
}
function feature(number, label, title, description, asset, reverse = false) {
  return page(label, [
    header(number, [0,0,24,1]),
    stack('copy', [
      text('label', label),
      text('headline', title, undefined, 'h1'),
      text('description', description),
    ], [reverse ? 15 : 0,2,9,12]),
    image('photo', assets[asset], [reverse ? 0 : 10,2,14,12], label),
    footer('物件研究     /     材料与触感', [0,15,24,1]),
  ]);
}

await createDeck(process.argv[2], {
  title: '玩具观察手册',
  grid: { margin: [64,48], gutter: [16,12] },
  tokens: { bg: '#FAF7F0', text: '#23201B', accent: '#A33719', muted: '#615A50',
    rule: '#B6AA99', font: 'Arial, "PingFang SC", sans-serif' },
  css: `
.header,.footer{justify-content:space-between;align-items:center;height:28px;font:bold 16px/24px var(--font)}
.index,.mark{font-size:14px;letter-spacing:1.6px}
.footer{color:var(--muted);border-top:1px solid var(--rule);align-items:end}
.copy{justify-content:center;gap:24px}
.label{color:var(--accent);font:bold 22px/32px var(--font)}
.headline{font:bold 74px/1.12 var(--font);letter-spacing:-3px}
.description{font:24px/1.65 var(--font);color:var(--muted)}
.gallery{display:flex;flex-direction:column;padding:48px 64px;justify-content:space-between}
.gallery h1{font:bold 54px/1.2 var(--font);letter-spacing:-2px}
.collection{gap:24px}
.item{flex:1;gap:16px}
.item img{height:236px}
.caption{font:bold 24px/32px var(--font)}
`,
  pages: [
    feature(1, '绒毛熊', '抱得越久，\n毛就越短。', '耳朵边缘磨得发亮，肚皮上的绒毛倒还蓬松。猜猜它常被拎着哪里走？', 'bear'),
    feature(2, '拼插积木', '同一块砖，\n换个位置。', '刚才还是桥墩的那块积木，转个方向，按在最上面，就成了烟囱。', 'bricks', true),
    page('一排玩具', [
      header(3),
      text('question', '手指记住了哪一种触感？', undefined, 'h1'),
      row('collection', [
        ['bear', '01   揉一揉柔软的绒毛'],
        ['bricks', '02   压紧两块积木'],
        ['digital', '03   按下十字方向键'],
      ].map(([key, caption]) => stack(key + ' item', [
        image('photo', assets[key], undefined, caption), text('caption', caption),
      ]))),
      footer('观察练习     /     三种动作'),
    ], { grid: false, className: 'gallery' }),
  ],
});
