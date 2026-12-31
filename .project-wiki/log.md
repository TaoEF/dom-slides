# Project Wiki Log

| Date | Change |
| --- | --- |
| 2026-12-31 | #80 新稿、保存和下载共用静态交接说明，验证离线转发、接收方启动服务后写回、审阅范围与原有元数据保留。 |
| 2026-12-30 | #77 页面操作共用 Runtime 协作写入路径，补充增删局部恢复、顺序与 PPTX、拒绝越界及 ID 不复用测试。 |
| 2026-12-30 | #74 新增仅用于新建的 JS 生成入口与可选 CSS Grid。复用限于生成时，成品仍按 HTML 协作。补充保存、手动模式、QA 与 PPTX 联合验证。 |
| 2026-10-28 | 创建系统架构、模块、保存协作契约、导出与验证方法五个事实实体，并连接两个开发治理实体；保留既有文档，历史恢复稿不自动晋升。 |
| 2026-10-28 | 原编辑器工作完成；按 selection 源码与测试补充多选和统一编辑入口，首次导入另行固定验证。 |
| 2026-10-28 | Issue #2 实验分支接入 Pretext 1.0.0 文字测量与显式适配；保留 DOM 编辑、复杂样式回退及浏览器导出真值，新增隔离演示页与回归。未集成 main 或正式发布。 |
| 2026-10-28 | Pretext 实验独立审查发现固定宽高比/尺寸包含会伪造自然高度；解除副本尺寸约束并增加真实纵向溢出后验检查，补充 aspect-ratio、contain:size、container-type:size 回归。 |
| 2026-10-28 | Issue #2 第二阶段增加只读 AI 文字测量/检查命令，固定单位、快照和错误反馈，Skill 主文仅补按需调用规则。 |
| 2026-10-28 | 第二阶段独立审查的三项 P2 已修复：禁用内容脚本并拒绝文档跳转，报告未标注/嵌套直接文字，以及祖先隐藏和裁切；增加对应定向回归。 |
| 2026-10-28 | Issue #2 最小收尾固定现有本地接口 v1 约定，去掉文字适配实验标记，新建独立 Flex 联动示例；补充真实拉伸/兄弟让位、富文本保存导出及字体失败保留原稿验证。 |

| 2026-10-28 | Issue #11 紧凑 UI：170px 侧栏、缩略图顶部留边、纯文字模式 Toggle、＋添加、黑色元素工具条、循环对齐、适配移入更多菜单与图片中文模式；用户明确暂缓调色板，保留原生选色。 |
| 2026-10-28 | Issue #11 独立审查两项 P2 已修复：异步文字适配面板键盘焦点交接与窄屏保存状态入口；补充菜单跳过隐藏项及窄屏状态可达回归。 |

| 2026-10-29 | Issue #12 同步已实现的审阅、预览页面管理、文字适配与导出边界，新增标准 Skill 安装和完整源码运行环境说明；显示品牌/公开仓库统一 HTML-PPT-Canvas，技能标识 html-ppt-canvas，保留 html-design 技术路径兼容。 |

| 2026-10-29 | Issue #13 按最终命名统一当前产品品牌、公开仓库和技能调用为 dom-slides；更新安装与运行入口，保留 html-design 技术路径、内部标识及历史记录。 |

| 2026-10-30 | Issue #25 增加display:contents语义群组、逐级进入和组变换，CSS/真实成员几何为真值；同步探针保护Grid/Flex与结构CSS，QA检查成员，PPTX复用原生DOM群组。当前对象仍需data-el，自动发现未实现。 |

| 2026-10-30 | Issue #25 单次独立审查两项修复：拒绝链接短语上下文内插块级组，并对组合/取消做局部HTML重解析树稳定检查；群组外框排除透明/隐藏祖先内成员，避免不可见吸附与框选。 |

| 2026-10-30 | Issue #26 增加与菜单同守卫的组合/取消和当前页/组内全选热键；输入、IME、源码、裁切和缩略图保持局部语义。原帮助toast升级为持久可关闭、带平台键位与焦点约束的说明dialog，保留现有编辑器视觉。 |

| 2026-10-30 | Issue #28 为语义群组和临时多选补真实角点投影方向框，共用旋转中心/手柄和局部等比缩放锚点；持久标量相对真实父轴且纳入同次历史，临时方向不落盘。嵌套提示不双加，QA/参考线和导出继续成员CSS真值。 |

| 2026-10-30 | Issue #31 修复PPTX直接文字容器的CSS垂直对齐和同节点背景/自身文字原生子组，保留外层嵌套与可编辑重排；非对称边距回归同时发现并修正PptxGenJS4文字margin的实际左右下上顺序。真实用户稿只读导出核对叶子几何，活跃HTML不写回。 |

| 2026-10-30 | Issue #31 唯一审查P2修复：收集真实文字布局item并优先解析可表达align-self；Flex column保持主轴语义，固定Grid轨道/混合item不能表达为整框anchor时明确notes与顶部回退。直接文字卡片及原生组合/几何保持不变。 |

| 2026-10-30 | Issue #33 在保存快照QA中接入固定本地axe文字对比度规则，独立覆盖所有画板；1:1/复杂背景/缺失报告保留未确认，有界定位与证据。仅QA在强CSP下运行可信异步诊断器，稿件脚本仍禁用，旧文字接口保持隔离契约。 |

| 2026-10-30 | Issue #33 单次审查三项修复：不透明卡片遮住远祖先渐变时保留确定axe事实；原生非文字控件不再把内部value当可见文字；form-only缺标记补TEXT_UNMARKED与不完整覆盖。旧测量接口不变。 |

- 2026-11-09: #35 minimal saved-snapshot inspect/staged sparse edits and #36 independent artboard sizing; bounds and deferred provenance/MCP remain explicit. #37 independent readonly prototype only.
- 2026-11-09: #37 user feedback shifts prototype validation from view switching to editable same-DOM workspace, cross-artboard movement/reuse, and unchanged original thumbnail navigation; isolated opt-in iteration, not main release.
- 2026-11-15: #40 manual mode converts every visible editable object on the current page out of Flex/Grid while preserving DOM nesting. It freezes necessary wrapper boxes, restores authored styles on return to flow, and rejects geometry that cannot be preserved. #41 records general element clipboard support as the next independent version.
- 2026-11-19: #57 区分页级与文档级 AI 撤回。整份撤回仅在审阅汇总中显示，须明确确认，服务端也拦截未确认的整份请求。
- 2026-11-23: #58 保留原生 PPTX 中文章节标题的单行显示。真正多行的标题及正文保留折行能力。
- 2026-11-23: #58 简化缩略图拖拽与键盘焦点，缩略图 Enter 复用页面事务插入空白页。

- 2026-11-26: #62–#65 元素剪贴板按源页面坐标定位，兼顾同页空位、跨页与画板滚动；多选框内普通点击和拖动保留多选；文字块右键提供行高和字距。

- 2026-11-26: #64 横排块级文字的行高沿基线控制，去掉首尾行的额外行距。

- 2026-11-26: Seth 稿 PPTX 回归覆盖单行编辑器标题、带格式的行内文字、混合卡片内独立说明以及按文档保留字号数值。

- 2026-12-04: 用生橙资质稿复现 PPTX 兼容问题，独立保留渐变字和背景，按实际位置导出网格与有间距的文字块，保留超链接及图片外投影。以只读快照验收。

- 2026-12-04: 以同一份最小复现和生橙稿核对 PPTX 可见性、局部裁切和层叠。基础矩形继续使用原生形状，以 Chromium 绘制顺序保留交错对象。

- 2026-12-05: #69 用 48 项导出测试复现混合容器文字、默认绘制顺序及普通图的取景/圆角/镜像，分别验证原生文字、形状和原图关系。

- 2026-12-05: 在 #69 的本地验收基础上复用 #23 的逐对象捕获，复验 CSS 图片底图、重复渐变和纹理字，核对文字可编辑性和透明边缘。

- 2026-12-06: #31 用导出边缘测试 F3 核验 Flex 底对齐和富文本行数。处理浏览器计算值 flow-end 和不换行的水平 Flex row 的直接 br 子项，嵌套及普通文本的显式换行继续保留。
