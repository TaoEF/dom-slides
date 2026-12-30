import { counters, inspectHTML, preserveCounters } from './review-html.mjs';
import { page, renderInsertedPage } from './create.mjs';

const fields = new Map([
  ['insertPage', ['op', 'position', 'title', 'page']],
  ['movePage', ['op', 'pageId', 'position']],
  ['deletePage', ['op', 'pageId']],
]);

export const isPageBatch = operations => operations.some(op => fields.has(op?.op));

export function validatePageBatch(operations) {
  for (const op of operations) {
    const allowed = fields.get(op?.op);
    if (!allowed || Object.keys(op).some(k => !allowed.includes(k)))
      throw new Error('Use a separate page batch with only supported fields.');
    if (op.op === 'insertPage') {
      if (Object.hasOwn(op, 'page') && (typeof op.page !== 'function' || Object.hasOwn(op, 'title')))
        throw new Error('Supply a page() or a title, not both.');
      if (Object.hasOwn(op, 'title') && (typeof op.title !== 'string' || !op.title.trim() ||
          !op.title.isWellFormed() || op.title.length > 256 || /[\0\r\n]/.test(op.title)))
        throw new Error('Expected a non-empty single-line page title up to 256 characters.');
    } else if (typeof op.pageId !== 'string' || !op.pageId || op.pageId.length > 256) {
      throw new Error('A stable pageId is required.');
    }
    if ((op.op === 'movePage' || Object.hasOwn(op, 'position')) &&
        (!Number.isInteger(op.position) || op.position < 1 || op.position > 100))
      throw new Error('Page position must be a 1-based integer from 1 to 100.');
  }
}

function verify(doc, scan) {
  if (!doc.safe || doc.pages.length !== scan.pages.length ||
      scan.pages.some((p, i) => !p.pageId || p.pageId !== doc.ids[i]))
    throw new Error('Expected uniquely identified direct pages matching the rendered stage.');
  if (scan.resources.imagesFailed || scan.resources.fontsFailed || scan.resourceErrors.length)
    throw new Error('Required page resources failed; work copy is unchanged.');
}

// Keep non-page bytes, including whitespace, in place. This matters to single-page review.
export async function stagePages(html, operations, inspect) {
  const doc = inspectHTML(html);
  if (!doc.safe || !doc.pages.length) throw new Error('Unsafe or empty page structure.');
  const before = await inspect(html);
  verify(doc, before);
  const used = new Set();
  for (const node of doc.nodes) {
    const element = node.attrs?.find(a => a.name === 'data-el');
    if (element) used.add(element.value);
  }
  let sequence = counters(doc)['data-page-seq'];
  const pages = before.pages.map((p, i) => {
    const loc = doc.pages[i].sourceCodeLocation;
    return { id: p.pageId, width: p.width, height: p.height, source: html.slice(loc.startOffset, loc.endOffset) };
  });
  const changes = [];
  for (const op of operations) {
    const index = (op.position ?? pages.length + 1) - 1;
    if (op.op === 'insertPage') {
      if (index > pages.length || pages.length >= 100) throw new Error('Insertion outside page range or 100-page limit.');
      if (!Number.isSafeInteger(++sequence) || sequence < 1) throw new Error('Invalid page sequence.');
      const id = 'p' + sequence;
      const { width, height } = pages[Math.max(0, index - 1)];
      const content = op.page ?? page(op.title ?? '未命名页面', []);
      const source = renderInsertedPage(content, id, used, [width, height]);
      pages.splice(index, 0, { id, width, height, source });
      changes.push({ op: op.op, pageId: id, status: 'applied', position: index + 1 });
      continue;
    }
    const from = pages.findIndex(p => p.id === op.pageId);
    if (from < 0 || !doc.byId.has(op.pageId)) throw new Error('Unknown original pageId: ' + op.pageId);
    const change = { op: op.op, pageId: op.pageId, status: 'applied', previousPosition: from + 1 };
    if (op.op === 'deletePage') {
      if (pages.length === 1) throw new Error('Cannot delete the last page.');
      pages.splice(from, 1);
    } else {
      if (index >= pages.length) throw new Error('Move outside page range.');
      if (index === from) change.status = 'no-op';
      const [moving] = pages.splice(from, 1);
      pages.splice(index, 0, moving);
      change.position = index + 1;
    }
    changes.push(change);
  }

  const order = pages.map(p => p.id);
  const affected = [...new Set([...doc.ids, ...order])]
    .filter(id => doc.ids.indexOf(id) !== order.indexOf(id))
    .map(pageId => ({ pageId, elementId: null }));
  const result = { changes, order, affected, affectedTruncated: false, impactCoverage: 'page-order' };
  if (!affected.length) return { next: html, result };

  // One slot per surviving original page. Inserts go immediately before their
  // next surviving sibling, or at the end. Leave the document shell untouched.
  let cursor = 0, pending = 0, next = '';
  for (const [i, node] of doc.pages.entries()) {
    const { startOffset, endOffset } = node.sourceCodeLocation;
    if (startOffset < cursor || endOffset > doc.stage.sourceCodeLocation.endTag.startOffset)
      throw new Error('Overlapping or invalid page boundaries.');
    next += html.slice(cursor, startOffset);
    cursor = endOffset;
    if (!order.includes(doc.ids[i])) continue;
    while (pending < pages.length) {
      const p = pages[pending++];
      next += p.source;
      if (doc.byId.has(p.id)) break;
    }
  }
  const end = doc.stage.sourceCodeLocation.endTag.startOffset;
  next += html.slice(cursor, end) + pages.slice(pending).map(p => p.source).join('') + html.slice(end);
  if (Buffer.byteLength(next) > 32 * 1024 * 1024) throw new Error('Page batch exceeds 32 MiB.');
  next = preserveCounters(next, html);
  const after = inspectHTML(next);
  if (!after.safe || after.ids.length !== order.length || after.pages.some((node, i) => {
    const loc = node.sourceCodeLocation;
    return after.ids[i] !== order[i] || next.slice(loc.startOffset, loc.endOffset) !== pages[i].source;
  })) throw new Error('Page edit would change the document structure.');
  const rendered = await inspect(next);
  verify(after, rendered);
  for (const [i, p] of pages.entries()) {
    const actual = rendered.pages[i];
    if (!doc.byId.has(p.id) && (p.width !== actual.width || p.height !== actual.height))
      throw new Error('Inserted page size conflicts with document CSS.');
  }
  return { next, result };
}
