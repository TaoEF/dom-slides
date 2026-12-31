# 新建多页文档

适合有共用页眉、重复版式或跨行列布局的新稿。若只有一个特殊页面或需要自定义 SVG、富文本、表格等结构，可直接按 SKILL 的 HTML 契约编写。这里的 API 不限制编辑器能处理的 DOM。

`create.mjs` 只依赖 Node 内置模块和同目录的 `editor.js`、`document-guide.mjs`。生成的 HTML 已内嵌编辑器和交接说明。以下代码在源码根目录另存为 `make.mjs`，运行 `node make.mjs`。若使用已安装且含这三个文件的 skill，把 import 换成生成脚本到该目录的相对路径或绝对路径。目标目录须已存在。新文件使用独占创建，路径被占用会失败。

```js
import { createDeck, page, text, row, stack } from './html-design/create.mjs';

const header = number => row('header', [
  text('series', '产品研究'), text('number', number),
], [0,0,24,1]);

function chapter(number, title, body) {
  return page(title, [
    header(number),
    stack('content', [
      text('title', title, undefined, 'h1'),
      text('body', body),
    ], [0,4,16,10]),
  ]);
}

await createDeck('study.html', {
  title: '产品研究',
  size: [1280,720],
  grid: { columns: 24, rows: 16, margin: [64,48], gutter: [16,12] },
  tokens: { accent: '#244493', text: '#151515' },
  css: `
    .header{justify-content:space-between;color:var(--accent)}
    .content{gap:24px}
    .title{font-size:64px;line-height:1.3}
    .body{font-size:26px;line-height:1.5}
  `,
  pages: [
    chapter('01', '从哪里开始？', '先观察一个真实的使用场景。'),
    chapter('02', '记录什么？', '写下每次停顿之前的那个动作。'),
  ],
});
```

## 使用规则

- `createDeck(path, {title, pages, size, grid, tokens, css, lang})` 写出静态单文件 HTML。默认 1280×720，宽高各 1–4096 整数像素，默认语言 zh-CN。tokens 的键不带 `--`，值写单一 CSS 值，放在 `style[data-design]`。css 写可信的共享样式。生成脚本是本地代码，请勿执行外部不受信任的代码或插入不受信任的 CSS。
- `page(title, children, {className, grid})` 默认沿用文档设置。页面指定的网格完整替换文档网格，`false` 切回普通布局。省略文档 grid 时所有页面默认普通流。每页初始均为排版模式。
- `grid: {}` 启用 24×16 网格。margin 为 [左右,上下]，gutter 为 [列间,行间]，单位像素，默认均为 [0,0]。网格页的每个直接子项必须有零基 `[x,y,w,h]`，跨度为正整数。内容区每列宽为 `(画布宽 - 2×左右边距 - (列数-1)×列间距) / 列数`，跨列区域包含内部间隔。行同理。实际几何由 CSS Grid 计算。允许有意叠放。
- `row(key, children, box)` 横排，`stack(...)` 纵排，`group(...)` 输出普通 div 容器，无编辑器编组语义。内层用 CSS 的 gap、flex、grid 等布局。非网格页和容器子项省略 box。
- `text(key, value, box, tag)` 用字符串或数字，默认 p，也可指定 h1–h6 或 span。自动转义，换行生成同一文字对象内的 br。`image(key, src, box, alt)` 输出真实 img，默认填满并居中裁切，可在 css 指定 object-position。相对路径以 HTML 为准，外发自包含文件可直接传 data URL。
- key 用英文、数字、下划线和连字符，以字母或下划线开头。第一个词参与拼接 ID，所有词都是 class。例如 `stack('left card', [text('label', '温度')], box)` 在第一页生成 p1-left、p1-left-label。重复卡片用不同首词共享 card 样式。
- 初始生成后，**已有 HTML 是唯一真值**。修改使用 [协作流程](collaboration.md) 和 [局部操作](canvas-runtime.md)。不要重跑脚本覆盖文件。公共函数没有运行时绑定，单页改字独立，全局改风格通过 CSS 和变量。
- 生成后从完整源码运行 `node html-design/qa.mjs check study.html` 并看渲染结果。网格仅分配空间，内容可超出格子。长文应改跨度、字号或文案，工具不会裁掉格内文字或缩放整组以强行塞入。画布外仍会按原契约裁切。QA 不保证发现格子之间的所有遮挡。

完整源码可用 `node html-design/create-demo.mjs toys.html` 生成三页示例，使用仓库自带图片，前两页共用函数并互换图文位置，第三页采用 Flex。
