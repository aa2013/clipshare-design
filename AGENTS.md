# AGENTS.md — ClipShare 设计原型

本目录是 ClipShare 的 **Web 设计原型与设计规范**，不是 Flutter 客户端本体。
目标：用可交互的 Vue 原型验证视觉与交互，并沉淀成可移植到 Flutter 的 token 与规则。
页面使用演示数据，不接真实后端。

## 1. 单一事实源（冲突时按此优先级）

1. `design.md`：产品定位、页面需求、设计原则、Flutter 移植注意事项
2. `tokens.md`：token 语义契约（取值、用途、对比度、状态规则、遗留项）
3. `src/assets/styles/tokens.css`：实际实现
4. `/#/design-system`：可视化文档，必须与前三者一致

改 token 时必须三处同步（`tokens.css` / `tokens.md` / 设计系统页）；
涉及设计原则或跨端规则时，再更新 `design.md`。
不要凭记忆或截图取色改颜色。

## 2. 目录

- `design.md` — 需求与原则；`tokens.md` — token 契约
- `index.html`、`vite.config.ts`、`tsconfig.json`、`package.json` — Vue 工程入口
- `src/assets/styles/tokens.css` — 色彩/字号/间距/圆角/动效/层级
- `src/assets/styles/components.css` — 通用组件样式（按钮、chip、菜单、浮层基座）
- `src/assets/styles/design.css` — 设计系统页样式
- `src/assets/styles/sidebar.css` — 桌面侧栏原型
- `src/assets/styles/base.css` — 全局基础与舞台背景
- `src/components/cs/` — 通用组件（`C*` 前缀）
- `src/components/tools/ColorTuner.vue` — 运行时调色盘
- `src/views/design/` — 设计系统 01–10 节
- `src/views/pages|layout|components/` — 页面原型
- `src/i18n/locales/zh-CN.json`、`en-US.json` — 双语文案
- `dist/`、`node_modules/` — 构建/依赖产物，不手改
- `.idea/` — 已 gitignore

## 3. 命令

```bash
npm run dev        # http://localhost:5173，host: true，同一局域网可访问
npm run typecheck  # vue-tsc --noEmit，提交前至少跑一次
npm run build      # 类型检查 + 生产构建
```

不要擅自改端口（5173）；新增依赖前先询问。

## 4. 设计约束（硬性）

- **无边框**：卡片、弹窗、抽屉、菜单、输入框、选中态一律不描边；
  只有焦点态（`:focus-visible`）允许描边。
- **颜色只引用 token**：组件里禁止裸 hex/rgb；新增 token 必须同时提供暗色值，
  并同步 `tokens.md` 与设计系统页。
- **品牌三档不混用**：
  - `brand` = 文字档（链接、按钮文字、强调图标）
  - `brand-fill` = 填充档（FAB、进度、实心选中）
  - `brand-soft` = 选中淡底；选中文字必须用 `brand-soft-ink`
- **选中态**：
  - 白色卡片上的 chip/tab/avatar：实色 `brand-soft`
  - 侧栏/顶栏导航：`color-mix(brand-soft 70%, transparent)`
  - 毛玻璃悬浮导航（底部导航）：彩色透光玻璃胶囊——亮色 `color-mix(brand 12%, transparent)`、
    暗色 `color-mix(ink 14%, transparent)`，叠二次磨砂（`--glass-blur-sm`）；
    字形亮色 `brand-soft-ink`、暗色 `on-brand`；淡底 tint 与实心渐变在该材质上已否
  - 不加边框、不加内发丝线
- **Hover**：
  - 文本按钮：`brand-hover-bg`（品牌 10% 半透明）+ `brand-soft-ink`
  - 弹窗/抽屉内的次级按钮：`color-mix(ink 8%, transparent)`
- **浮层**：
  - 菜单、toast、导航、悬浮操作条 = 毛玻璃面板
  - 弹窗 = **毛玻璃遮罩 + 半透明渐变毛玻璃面板**（`--dialog-panel-*`：85% 透明度 + blur 5px）
  - 抽屉/底部面板 = **毛玻璃遮罩 + 实色微渐变面板**（`--overlay-panel-*`），面板不叠加 `backdrop-filter`
- **两套主题**：所有视觉改动必须在亮色与暗色下各检查一次；不得只改亮色。
- **设计系统页只展示纯设计**：不出现 Flutter 代码、Dart 片段或映射表；
  跨端内容统一写在 `design.md`。
- 品牌色、渐变、圆角、字号阶梯属于已定案项；要改先给 token 方案，用户确认后再铺开。
- **小屏可用性（硬性）**：新增「网页自身功能」——指服务于浏览/操作本页、而非演示设计稿的
  交互，如章节目录、锚点导航、回到顶部、吸顶工具条、字号/阅读控件、复制分享——必须同时
  给出小屏形态，不得只在大屏容器里成立。
  - 基准视口 **384×679**（CSS px，最小目标机）：该宽度下主操作可达、不遮挡正文、
    不与固定条或安全区重叠。
  - 触控替代：只靠 hover 才出现的入口，须提供常驻或点击可触发的等价路径。
  - 断点：小屏以 `720px` 为界（与 `design.css` 现有写法一致），需要更窄一档时用 `480px`；
    不要为 384 单写第三个数。
  - 验收：与「亮/暗两套」并列，亮/暗 × 大屏/384 小屏 四种组合各过一遍。

## 5. 代码约束

- Vue 3 `<script setup lang="ts">`；通用组件放 `components/cs`，页面级放 `views`。
- 样式优先复用现有 class 与 token；不要引入第二套 CSS 体系或 UI 库。
  Tailwind 保留为 token 桥接，不用 arbitrary values 绕过 token。
- **复用优先**：能复用的不要重写，功能相似的先抽象再实现——抽公共组件或公共状态，
  差异用参数/模式区分；新增弹窗、选择器、列表等重复形态前，先确认现有实现能否扩展承载。
- 所有用户可见文案走 i18n，`zh-CN` 与 `en-US` 必须同时补齐；不要只改一边。
- 注释用中文，克制，解释“为什么”而不是“是什么”；不写大段说明。
- TypeScript `strict` + `noUnusedLocals`；不要新增 `any` 兜底。
- 交互必须是真实可用的（不是截图）；演示数据可以写死。
- **ColorTuner**：只在运行时临时改写 token；禁止读写 localStorage、禁止持久化；
  刷新必须回到 `tokens.css` 的定案值；调色盘的临时值不得当作设计定案。
- 允许持久化的只有主题与窗口外观：`cs-theme`、`cs-win-backdrop`、`cs-win-chrome-clear`、`cs-glass`（毛玻璃总开关）。
- 字体与图标使用本地资源（Inter woff2 / SVG sprite）；不引入外部 CDN 或 Google Fonts。

## 6. 工作流

1. 改动前先读 `design.md`、`tokens.md` 与相关组件；不确定先问，不要猜。
2. 设计类改动先给 token/方案（文字或 HTML 预览），用户确认后再实现。
3. 每轮至少跑 `npm run typecheck`；涉及构建或全局样式时跑 `npm run build`。
4. 视觉改动在浏览器里看亮/暗两套，并在 384×679 下过一遍页面级新增交互
   （回到顶部、目录、吸顶条等）；必要时用截图确认，不要只凭代码判断。
5. 用户确认设计定稿后立即 `git commit`（不等提醒）。
6. 完成标准：
   - typecheck/build 通过
   - 设计系统页同步
   - zh-CN / en-US 同步
   - 亮暗两套都检查
   - 页面级新增功能已在 384×679 下验证（可达、不遮挡正文）
   - 无裸色值、无边框、无 Flutter 内容混入网页

## 7. 当前不做

- 不移植到 Flutter（只在 `design.md` 记录注意事项）
- 不接后端、不做真实同步
- 不擅自新增页面或组件体系
