---
id: architecture.html-design
type: architecture
status: active
owners:
  - html-design/src/
  - html-design/server.mjs
  - html-design/build.mjs
updated: 2026-12-31
sources:
  - path: html-design/document-guide.mjs
    status: current
  - path: html-design/create.mjs
    status: current
  - path: html-design/create.test.mjs
    status: current
  - path: PRODUCT.md
    status: current
  - path: README.md
    status: current
  - path: html-design/build.mjs
    status: current
  - path: html-design/server.mjs
    status: current
  - path: package.json
    status: current
  - path: html-design/SKILL.md
    status: current
  - path: html-design/references/runtime.md
    status: current
related:
  - module.editor
  - contract.document-collaboration
  - feature.export
  - architecture.ai-development-system
confidence: high
---

# dom-slides 架构

## Summary

人与 AI 协作的 HTML 画板，显示品牌为 dom-slides，技能标识为 dom-slides；物理 html-design/ 路径、DOM 属性、CLI 路径与 Wiki ID 保持兼容。内嵌编辑器可离线普通编辑并下载 HTML，外链资源仍需可用；本地 Node 服务提供写回、编辑权协调、AI 审阅和 PDF/PPTX 导出。当前是桌面浏览器优先的本地工具。


## Source Of Truth

新稿可用 `html-design/create.mjs` 从普通 JS 函数生成静态 HTML，或直接手写。页级可选 Grid 用零基格坐标编译为 CSS Grid，横纵排用 Flex。页面与容器路径决定 data-el，不保存组件实例表、生成脚本或网格模型。生成后以 HTML 为准，编辑、手动切换和导出不依赖生成入口。已有文件拒绝覆盖。见 [新建说明](../../html-design/references/authoring.md) 和 `node --test html-design/create.test.mjs`。

`html-design/src/` 是编辑器源码；`build.mjs` 通过 esbuild 输出 IIFE 到 `html-design/editor.js`。`server.mjs` 提供静态预览与本地 API；`documents.mjs` 管理文档；`export.mjs` 与 `pptx.mjs` 负责导出。


## Contracts

单文件交接说明由 `document-guide.mjs` 提供。新稿通过 `guideHTML` 写入。自动保存只补缺，防止更新旧说明被当成全局修改而接受其他页。显式下载 HTML 时在副本上刷新受管 meta，保留第三方 generator。说明包含公开的离线使用、Skill 和服务入口，不含运行时凭证。审阅只忽略与当前生成内容完全一致的说明标签。旧稿要升级内嵌编辑器才会在保存时补齐。

画板使用 `[data-stage]` / `[data-artboard]`。HTML 内嵌内容、样式和编辑器；界面使用 Shadow DOM。本地服务默认绑定 127.0.0.1:8876，属于本机工具，不作为远程多用户服务部署。

内容排版直接使用原生 CSS Grid/Flex，HTML/CSS 继续作为布局真值，无需额外网格坐标模型或默认框架依赖。列数、比例及跨行列关系随内容选择，12列仅是可选方案；Agent 修改原生规则，浏览器提供真实几何与换行，不能把某份示例稿固定为后续页面模板。具体制作指导见 `html-design/SKILL.md`。


## Workflows

安装技能使用标准 skills CLI（Node22.20+），不安装 Node、本项目依赖或服务。已安装 skill 目录只提供技能资源，不是完整源码根；优先复用匹配源码，否则克隆公开 TaoEF/dom-slides 仓库到新目录，再在含根 package.json/package-lock.json 的目录 `npm ci`（运行时Node20+）。完整安装、浏览器和端口步骤见 `html-design/references/runtime.md`。

运行 `npm start` 后打开示例。新设计须位于实际服务根目录内；非默认端口须给 CLI 设置相同 HTML_DESIGN_ORIGIN，不能双服务写同根。源码改动运行 `npm run build`，文档内嵌脚本通过协作交接单独升级。当前集成分支和 GitHub 对象见 `.harness/project.json`。


## Failure Modes

重建演示稿会覆盖人工修改；仅重建编辑器不会更新旧 HTML 内嵌脚本；多个服务同时写同一目录不受进程内单写者协议保护。


## Update Rules

模块边界、运行方式、DOM 标记、构建和交付边界改变时同步本页及 README。


## Open Questions

公开源码与标准 Skill 安装入口不代表已部署测试服或正式服；首个正式版本及兼容性支持矩阵尚未定义。
