# Canvas Runtime v1

Local snapshot inspection and staged sparse edits for explicit `data-artboard` /
`data-el` objects. UTF-8 HTML/CSS/DOM remain the sole design truth. JSON is derived,
never a parallel document. No MCP server or external API is installed.

## Read

```sh
node html-design/runtime-cli.mjs inspect design.html
node html-design/runtime-cli.mjs inspect design.html --page p2 --element title --details
node html-design/runtime-cli.mjs check design.html
```

`inspect` reads saved bytes; `source.revision` is their SHA-256. It cannot see
unsaved browser edits. For active files obtain a current AI work copy through
[collaboration](collaboration.md), and supply `--base-url` with the original
loopback URL to resolve resources. Without it a temporary read-only resource
server uses the input directory. Content scripts/navigation are disabled.

Environment: 1280×900 CSS-pixel viewport, device scale1; animations and editor
stage transforms disabled. Geometry uses artboard-relative transformed
border-box bounds; local sizes/angle report supported geometry only. This is
not a guarantee of matching another window's media queries or interactive DOM.
Fonts settle before measurement; network and embedded decode failures remain explicit. Staging also waits for faces activated by mutations and rejects failed required fonts/images. Per-page
size contains actual border-box dimensions and inline/computed declarations.

The design section returns up to64 root design-token declarations and computed values; editable:false explicitly marks unsupported stylesheet structure.

Object capabilities describe the limited mutation set. Unmarked content is not
a discovered editable object. Missing/duplicate IDs remain null/invalid; they
are not invented. Semantic groups and crop objects refuse direct style patches.
Style facts separate inline declarations from computed values. `--details`
adds at most8 matching declarations/property and unreadable stylesheet evidence;
`resolution: evidence-only` does not claim complete cascade/provenance or human
edit attribution. Inspect includes at most100 objects, 1000 text units/object,
100 pages,2000 scanned objects,500 images and350k JSON characters for page/object
payload. Coverage states seen/returned/truncated; unknown or truncated is not a
clean pass. Do not treat missing entries as absent from the source.

`check` invokes existing [QA](qa.md), with its own coverage and limits. No new
QA engine, automatic fixes or aesthetic score is introduced.

## Stage sparse edits

```sh
node html-design/collaborate.mjs begin designs/design.html
node html-design/runtime-cli.mjs apply /absolute/session.json request.json
node html-design/collaborate.mjs commit /absolute/session.json
```

Only `apply` stages edits, only in a live collaboration work copy. The required
request revision identifies the **current work-copy bytes**, distinct from the
canonical baseline in session.json. Inspect a work copy to get its revision.
Existing commit alone writes canonical HTML and starts existing AI review;
cancel remains available. A staged result has `committed: false`.

```json
{
  "revision": "<64-character SHA-256 of current work-copy bytes>",
  "operations": [
    {"op":"replaceText","pageId":"p2","elementId":"p2-title","text":"A shorter title"},
    {"op":"setStyle","pageId":"p2","elementId":"p2-body","style":{"color":"#202020"}},
    {"op":"setPageSize","pageId":"p3","width":1080,"height":1080}
  ]
}
```

Each operation is self-contained; only intentionally changed properties belong
in `style`. Omitted properties remain unchanged. `null` explicitly removes an
inline declaration, exposing authored CSS. Unknown fields, unsafe values,
unsupported targets and stale revisions reject the entire batch before writing.
No default values are synthesized. One operation/target and1–32 operations/batch.
Plain-text replacement refuses nested/rich markup and escapes HTML characters. Text must be well-formed Unicode with LF newlines and no NUL; HTML-parser normalization must not silently change the requested text.

Style allowlist: color,background-color,font-size,font-weight,line-height,
letter-spacing,text-align,width,height,min-width,max-width,min-height,max-height,
padding,gap,object-fit,object-position,border-radius,opacity. CSS values must be
supported and at most240 units; URLs,semicolon/braces/HTML and !important are
rejected. Structural/position/transform operations remain direct-HTML work.

`setToken` takes only `op,name,value`, e.g.
`{"op":"setToken","name":"--brand","value":"#123456"}`. It requires exactly one
inline `style[data-design]` containing a single `:root` rule. Complex token CSS
is explicitly unsupported. Token writes affect the document and may be masked
by local overrides. No assumption that changing a declaration changes rendering.

A batch renders in an isolated browser first, writes exact source ranges, and reparses to verify unchanged element/attribute structure (except intended style fields);
unrelated HTML bytes stay unchanged. `changes` distinguishes applied/no-op;
failed batches return status failed and no work-copy write. No-op keeps byte
identity. Lease and work revision are rechecked before replacement, and a local
exclusive lock prevents competing Runtime apply calls. External programs that
bypass this lock can still race ordinary filesystem writes; canonical commit
continues to enforce the existing revision/lease protocol.

`affected` includes directly changed targets and observed text/style/geometry
changes among the first500 objects. `impactCoverage: bounded-observation` and
`affectedTruncated` explicitly limit this feedback: it is not a complete CSS
dependency graph. Changing tokens can require document-wide QA. Each change includes effective computed values for the requested fields (or actual page size), so declaration writes masked by CSS do not imply a visible change. Results contain
facts, no next-tool instructions. `source` returns previous/new work revision
and original documentRevision. Exit0=ok/applied/no-op,2=issues/incomplete,
1=invalid request/conflict/execution failure. Output schemaVersion1.

## 页面操作

同样使用 `applySession(sessionFile, request)` 或 `runtime-cli.mjs apply`，只修改协作工作副本。不要重新生成整份文件。先 inspect 核对目标页面 ID 与 revision。页面操作独立成批，最多 32 条，按数组顺序计算，不能与改字、样式、尺寸或变量混在同一批。

```json
{
  "revision": "<当前工作副本的 SHA-256>",
  "operations": [
    {"op":"insertPage","position":2,"title":"新增内容"},
    {"op":"insertPage","title":"附录"},
    {"op":"movePage","pageId":"p3","position":1},
    {"op":"deletePage","pageId":"p2"}
  ]
}
```

上例假设初始顺序 p1、p2、p3 且最大历史编号为 3，结果 `order` 为 p3、p1、p4、p5。

- `position` 从 1 开始，表示这一步完成后目标所在的页码。插入省略位置表示追加，省略标题为“未命名页面”。空白页继承前一页尺寸，在首位插入则参考原首页。新页使用 flow。
- 移动或删除用这一批开始时已存在的 `pageId`。移动只改变文档顺序，永久 ID 与正文中的手写页码保持原样。新增页 ID 从 `changes` 取得，下次 apply 可用。每步均保留 1–100 页，越界、失效 ID、混用普通操作、错误资源或版本冲突整批拒写。
- `order` 给出最终顺序，`changes` 的 previousPosition / position 对应每步操作的前后位置。`impactCoverage: "page-order"` 的 affected 只反映页面位置或存在性变化。依赖 :nth-child 的 CSS、共享样式、跨页引用可能受影响，提交前仍应 inspect 和 QA。
- 只有 Node 调用可传 [新建 API](authoring.md) 的 `page(...)` 结果，代替 title。可复用已有设计稿的 class、变量与资源，网格在该页上声明。旧稿没有生成器的默认样式时，需使用已有 class 提供文字、行列及图片样式。不会注入全局 CSS。JSON 不接受函数或任意 HTML。

```js
import { applySession } from './html-design/runtime.mjs';
import { page, text } from './html-design/create.mjs';

// sessionFile 和 revision 分别来自协作 session 和当前工作副本。
const result = await applySession(sessionFile, {
  revision,
  operations: [{
    op: 'insertPage', position: 2,
    page: page('章节', [
      text('title', '下一步', [0,2,20,4], 'h1'),
    ], { grid: { margin: [64,48], gutter: [16,12] } }),
  }],
});
console.log(result.order, result.source.revision);
```

插入和删除一般可逐页接受或放弃。已有页相对顺序变化、共享脚本或样式变化等沿用文档级审阅，整稿撤回仍需明确确认。

## Size contract

Explicit page sizing uses integer border-box CSS px1–4096, matching current
export limits. The original box-sizing/padding/borders stay intact; requested
size is converted to a content-box declaration if needed. Conflicting min/max
or important CSS rejects and rolls back. UI resize is one undo/redo action;
undo restores absence of the original inline style. Content keeps its original
responsive CSS and is not scaled automatically. New pages inherit current-page
size (empty documents default1280×720); copied pages retain source dimensions.
PDF retains each page's actual dimensions. PPTX normalizes same-ratio pages to
the first page and rejects mixed ratios. Workspace position is not page size.

## Future thin MCP mapping (not implemented)

An adapter can map canvas.inspect to inspectFile, canvas.apply to applySession,
and canvas.check to existing checkFile. It must preserve source kind, environment,
revision, sparse optional fields/null semantics, atomic rejection, bounded
coverage, effective results and committed:false. It must not synthesize full
style payloads from computed state or implicitly commit staged edits. Browser
UI and CLI can reuse the same trusted sizing/geometry functions. Live unsaved
DOM inspection, tool-bound schemas/authentication and wider mutation coverage
require separate extensions; this local API is not a remotely exposed service.
