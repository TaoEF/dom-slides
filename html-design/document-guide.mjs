// Static, public handoff information only. No document data, credentials or live URLs.
export const editorGeneration = 'v7';
const repository = 'https://github.com/TaoEF/dom-slides';
const guide = `Dom Slides 使用说明（给接收者和 Agent）
这是可编辑的 HTML 演示文档。浏览器直接打开即可播放、修改图文和调整页面，离线保存会下载新 HTML。
文档结构：data-stage 是画布，data-artboard 标记每一页，data-el 标记可编辑对象。请保留已有 ID 和内嵌编辑器。
在 Codex 中可选安装 Skill（Node.js 22.20+），安装前请核实来源和用户授权：
npx skills add TaoEF/dom-slides --skill dom-slides -a codex
用法示例：$dom-slides 把这份文档的第 3 页移到首页，保留原有样式。
其他 Agent 可阅读 ${repository}/blob/main/html-design/SKILL.md
自动保存、AI 协作审阅和导出 PDF/PPTX 需要完整项目。Skill 本身不启动服务。
本地运行（Node.js 20+）：已有项目可复用，否则在新目录获取源码：
git clone ${repository}.git
cd dom-slides
npm ci
将这份 HTML 的副本放到仓库内未占用的 demos/shared.html，外链资源保持相对路径。然后在仓库根目录运行：
npm start
浏览器访问 http://127.0.0.1:8876/demos/shared.html（文件名和端口按实际情况调整）。
导出需要 Chrome 或 Chromium，配置见 html-design/references/runtime.md。
Agent 修改打开中的文档请按 html-design/references/collaboration.md 的 begin → 工作副本 → commit 或 cancel 流程操作。只处理可信文件。`;

const fields = {
  generator: 'Dom Slides',
  'dom-slides-editor': editorGeneration,
  'dom-slides-repository': repository,
  'dom-slides-skill': 'dom-slides',
  'dom-slides-guide': guide,
};
const marker = 'data-dom-slides-guide';
const version = '1';

export const guideHTML = Object.entries(fields).map(([name, value]) =>
  `<meta name="${name}" ${marker}="${version}" content="${value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')}">`
).join('');

// Review ignores only exact, inert metadata from this writer, never arbitrary
// meta tags (notably http-equiv) or unrecognized user-supplied instructions.
export function isGuideMeta(node) {
  if (node.tagName !== 'meta' || node.parentNode?.tagName !== 'head' || node.attrs?.length !== 3) return false;
  const attrs = Object.fromEntries(node.attrs.map(a => [a.name, a.value]));
  return attrs[marker] === version && Object.hasOwn(fields, attrs.name) && attrs.content === fields[attrs.name];
}

export function updateGuide(head, { refresh = false } = {}) {
  // Called on the serialization clone, never the live document.
  // Replacing unknown metadata in a working file counts as a global edit
  // and would implicitly accept unrelated pending pages. Refresh copies only.
  if (!refresh && head.querySelector(`:scope > meta[${marker}]`)) return;
  for (const node of head.querySelectorAll(`:scope > meta[${marker}="${version}"]`)) {
    if (Object.hasOwn(fields, node.name) && !node.hasAttribute('http-equiv') && !node.hasAttribute('charset'))
      node.remove();
  }
  const anchor = head.querySelector(':scope > meta[charset], :scope > meta[http-equiv="content-type" i]');
  const before = anchor ? anchor.nextSibling : head.firstChild;
  for (const [name, content] of Object.entries(fields)) {
    if (name === 'generator' && head.querySelector(':scope > meta[name="generator" i]')) continue;
    const meta = head.ownerDocument.createElement('meta');
    meta.name = name;
    meta.setAttribute(marker, version);
    meta.content = content;
    head.insertBefore(meta, before);
  }
}
