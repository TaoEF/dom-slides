import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium } from 'playwright';
import JSZip from 'jszip';
import { createDeck, page, text, image, group, row, stack } from './create.mjs';
import { browserOptions } from './export.mjs';
import { createPreviewServer } from './server.mjs';
import { inspectFile } from './runtime.mjs';
import { checkFile } from './qa.mjs';
import { guideHTML } from './document-guide.mjs';

async function target(t) {
  const root = await mkdtemp(path.join(tmpdir(), 'dom-create-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  return path.join(root, 'new.html');
}

test('new decks escape copy, expand shared functions and never replace a file', async t => {
  const file = await target(t);
  const card = key => group(key + ' card', [text('name', 'a\r\n</p><script>bad</script>')]);
  const spec = { title: 'A & B', pages: [
    page('Say "hi"', [row('cards', [card('a'), card('b')])]),
    page('two', [image('photo', 'a.jpg', undefined, '" onerror="bad')]),
  ] };
  await createDeck(file, spec);
  const source = await readFile(file, 'utf8');
  const start = Buffer.from(source).subarray(0, 2048).toString('utf8');
  assert.ok(start.includes(guideHTML));
  assert.match(start, /npx skills add TaoEF\/dom-slides --skill dom-slides -a codex/);
  assert.match(start, /git clone https:\/\/github.com\/TaoEF\/dom-slides.git\ncd dom-slides\nnpm ci/);
  assert.match(start, /npm start\n.*127\.0\.0\.1:8876\/demos\/shared.html/);
  assert.match(start, /\$dom-slides /);
  assert.match(start, /references\/collaboration.md/);
  assert.match(source, /data-title="Say &quot;hi&quot;"/);
  assert.match(source, /p1-cards-b-name" class="name">a<br>&lt;\/p&gt;&lt;script&gt;/);
  assert.match(source, /alt="&quot; onerror=&quot;bad"/);
  assert.ok(source.includes('<script data-editor>' + await readFile(new URL('editor.js', import.meta.url), 'utf8') + '</script>'));
  await assert.rejects(createDeck(file, { ...spec, title: 'REPLACE' }), { code: 'EEXIST' });
  assert.equal(await readFile(file, 'utf8'), source);
});

test('invalid layouts fail before writing with a useful reason', async t => {
  const file = await target(t);
  const attempt = overrides => createDeck(file, { title: 'X', pages: [page('one', [])], ...overrides });
  await assert.rejects(attempt({ size: [4097, 20] }), /size/);
  await assert.rejects(attempt({ tokens: { x: '</style>' } }), /style/);
  await assert.rejects(attempt({ pages: [text('title', 'No board')] }), /expected page/);
  await assert.rejects(attempt({ pages: [page('one', [() => text('a', 'hi')])] }), /expected an element/);
  await assert.rejects(attempt({ pages: [page('one', [page('nested', [])])] }), /expected an element/);
  for (const grid of [{ cols: 8 }, { columns: 0 }, { rows: 1.5 }, { margin: [640, 0] }, { gutter: [0, 48] }, { margin: [-1, 0] }])
    await assert.rejects(attempt({ grid }), /grid/i);
  for (const box of [[0,0,25,3], [1,15,1,2], [0,0,0,1], [-1,0,1,1], [0.5,0,1,2], undefined])
    await assert.rejects(attempt({ grid: {}, pages: [page('one', [text('bad', 'x', box)])] }), /p1-bad/);
  await assert.rejects(attempt({ pages: [page('one', [stack('a', [text('b', 'hello')]), text('a-b', 'duplicate')])] }), /Duplicate/);
  await assert.rejects(attempt({ pages: [page('one', [text('bad', 'x', [0,0,1,1])])] }), /direct child/);
  await assert.rejects(readFile(file), { code: 'ENOENT' });
  await attempt({ grid: { columns: 2 }, pages: [
    page('Wide', [text('a', 0, [3,0,1,1])], { grid: { columns: 4, rows: 1 } }),
  ] });
  assert.match(await readFile(file, 'utf8'), /grid-column:4\/span 1;grid-row:1\/span 1">0<\/p>/);
});

test('overset text stays at its authored size and reaches existing QA', async t => {
  const file = await target(t);
  await createDeck(file, { title: 'Overflow', grid: {}, css: '.long{font:36px/48px Arial}',
    pages: [page('one', [text('long', 'Long copy '.repeat(100), [0,14,6,2])])] });
  const qa = await checkFile(file);
  assert.ok(qa.issues.some(i => i.elementId === 'p1-long' && ['ELEMENT_OUT_OF_BOUNDS','ANCESTOR_CLIP','TEXT_OVERFLOW'].includes(i.code)), JSON.stringify(qa.issues));
});

test('grid → manual → flow, edit, server save/reopen, inspect and native PPTX', async t => {
  const file = await target(t);
  const src = 'data:image/jpeg;base64,' + await readFile(new URL('../demos/assets/bricks.jpg', import.meta.url), 'base64');
  const header = text('title', 'Common', [0,0,24,3], 'h1');
  await createDeck(file, {
    title: 'Creation', grid: { margin: [64,48], gutter: [16,12] }, tokens: { brand: '#142456' },
    css: '.title{font:60px/72px Arial;color:var(--brand)}.intro{gap:12px}.intro p{font:24px/32px Arial}',
    pages: [
      page('One', [header, stack('intro', [text('a','First'), text('b','Second')], [0,3,10,13]), image('photo', src, [10,3,14,13])]),
      page('Two', [header]),
      page('Flow', [row('copy', [text('a', 'Flow'), text('b', 'Page')])], { grid: false }),
    ],
  });
  const server = await createPreviewServer({ root: path.dirname(file), port: 0 });
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const baseUrl = origin + '/new.html';
  const browser = await chromium.launch(browserOptions());
  try {
    const p = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
    p.setDefaultTimeout(6000);
    const alerts = [];
    p.on('dialog', d => { if (d.type() !== 'confirm') alerts.push(d.message()); return d.accept(); });
    await p.goto(baseUrl);
    await p.locator('.state-text').filter({ hasText: /^已保存$/ }).waitFor();
    await p.locator('[data-act=edit]').click();
    const first = p.locator('[data-artboard=p1]');
    const geometry = () => first.evaluate(board => {
      const b = board.getBoundingClientRect(), scale = b.width / board.offsetWidth;
      return Array.from(board.querySelectorAll('[data-el]'), el => {
        const r = el.getBoundingClientRect();
        return [r.x - b.x, r.y - b.y, r.width, r.height].map(n => n / scale);
      });
    });
    function close(actual, expected) {
      assert.equal(actual.length, expected.length);
      actual.forEach((n, i) => assert.ok(Math.abs(n - expected[i]) < 0.2, JSON.stringify({ actual, expected })));
    }
    const before = await geometry();
    close(before[0], [64,48,1152,72]);
    close(before[3], [64,211.25,470.667,32]);
    close(before[4], [550.667,167.25,665.333,504.75]);
    for (const mode of ['artboard', 'flow']) {
      await p.locator('[data-act=' + mode + ']').click();
      assert.deepEqual(alerts, []);
      assert.equal(await first.getAttribute('data-mode'), mode);
      close((await geometry()).flat(), before.flat());
    }
    const title = first.locator('[data-el=p1-title]');
    await title.dblclick();
    await title.fill('Revised');
    await p.keyboard.press('Escape');
    for (let i = 0; i < 60 && !(await readFile(file, 'utf8')).includes('Revised'); i++) await wait(100);
    await p.reload();
    assert.equal(await title.textContent(), 'Revised');
    assert.equal(await p.locator('[data-el=p2-title]').textContent(), 'Common');
    close((await geometry()).flat(), before.flat());
    const inspect = await inspectFile(file);
    assert.equal(inspect.objects.find(o => o.elementId === 'p1-title').capabilities.replaceText, true);
    assert.equal(inspect.design.tokens[0].name, '--brand');
    const response = await fetch(origin + '/__html-design/export/pptx', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin },
      body: JSON.stringify({ html: await readFile(file, 'utf8'), baseUrl, title: 'Test' })
    });
    if (!response.ok) assert.fail(await response.text());
    const zip = await JSZip.loadAsync(await response.arrayBuffer());
    const slide = await zip.file('ppt/slides/slide1.xml').async('string');
    assert.match(slide, /<a:t>Revised<\/a:t>/);
    assert.match(slide, /<p:pic>/);
    assert.match(await zip.file('ppt/slides/slide2.xml').async('string'), /<a:t>Common<\/a:t>/);
    assert.match(await zip.file('ppt/slides/slide3.xml').async('string'), /<a:t>Flow<\/a:t>/);
  } finally {
    await browser.close();
  }
});
