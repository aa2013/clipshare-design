# tokens.md — ClipShare Token 契约

本文件是 `src/assets/styles/tokens.css` 的**语义契约**。设计系统页、组件样式、
以及未来的 Flutter 主题都以这里为准；`design.md` 负责设计原则与 Flutter 注意事项。

- 唯一实现源：`src/assets/styles/tokens.css`
- 亮色为默认值，暗色在 `html.theme-dark` 中一一覆盖
- ColorTuner 只在运行时临时改写变量，**不写 tokens、不持久化**，刷新即回到定案值

## 0. 使用规则

1. **组件样式只允许引用 token**，不写裸色值；演示色样除外。
2. **语义优先**：先判断用途（surface / text / brand / status / state），再选 token；不要按色相挑色。
3. **默认不描边**：容器、卡片、弹窗、抽屉、菜单、输入框都不画边框；层次靠底色差、阴影与内边距。
4. **亮暗一一对应**：新增亮色 token 必须同时提供暗色值，并在本文件登记。
5. **派生值预计算**：`color-mix()` 的结果在 Flutter 等环境没有对应函数，跨端移植时以本文件记录的合成值为准。
6. **选中态文字必须用 `--brand-soft-ink`**，不能直接用 `--brand`；主色压在淡底上只有 4.09，不达 AA。

## 1. 表面 Surface

| Token | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--bg` | `#F0F2F5` | `#0C0E11` | 窗口/应用底 |
| `--surface` | `#FFFFFF` | `#24292F` | 卡片、浮层、输入框上层 |
| `--surface-2` | `#EBEEF2` | `#15181C` | 内嵌面：输入框、侧栏、代码块、单选/复选未选中底 |
| `--surface-3` | `#E3E7ED` | `#2E343B` | 更深一档：hover 填充（含单选/复选的 mark hover 提亮） |
| `--panel-bg` | `#DDE1E3` | `#24292F` | **仅侧栏框架**旧值；弹窗/抽屉不再使用 |
| `--overlay-panel-tint-from` | `#FFFFFF` | `#2E343E` | 抽屉/底部面板渐变起点（亮=白；暗=抬亮冷灰，脱离卡片层次） |
| `--overlay-panel-tint-to` | `#EEF2FB` | `#262A35` | 抽屉/底部面板渐变终点（亮=极淡冷紫；暗=右下沉一档） |
| `--overlay-panel-bg` | `linear-gradient(135deg, from, to)` | 同亮色公式 | 抽屉/底部面板材质 |
| `--dialog-panel-from` | `rgba(240,245,251,.85)` | `rgba(46,52,62,.85)` | 弹窗毛玻璃渐变起点（85% 半透明；亮=舞台兜底蓝白族，暗=抬亮冷灰族） |
| `--dialog-panel-to` | `rgba(232,238,250,.85)` | `rgba(38,42,53,.85)` | 弹窗毛玻璃渐变终点 |
| `--dialog-panel-blur` | `5px` | `5px` | 弹窗面板自身 backdrop 模糊（与遮罩 5px 叠成双层） |

> `--panel-bg` 目前只被侧栏框架引用，属于遗留命名；新代码不要再用它做弹窗底。
> **弹窗**内容面板是 85% 半透明渐变 + blur 5px 的毛玻璃（2026-11-15 定档）；**抽屉/底部面板**仍是渐变实色，毛玻璃只在遮罩层（见 §6）。

## 2. 文字 Text

| Token | 亮色 | 暗色 | 用途 | 对比度（亮色） |
|---|---|---|---|---|
| `--ink` | `#1F2329` | `#ECEFF3` | 主文字 | 15.8 on surface |
| `--ink-2` | `#4E5969` | `#B4BCC6` | 次级文字 | 7.1 on surface |
| `--muted` | `#616D7B` | `#99A3AF` | 辅助文字 | 5.3 on surface |
| `--faint` | `#8A95A1` | `#5F6B77` | 禁用态（不承担可读性） | — |

## 3. 分隔线 Line

| Token | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--line` | `#E2E6EC` | `#333940` | 菜单分组、表头下缘 |
| `--line-2` | `#D4DAE2` | `#424A54` | 更明显一档：色样轨道、分隔 |

## 4. 品牌 Brand

| Token | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--brand` | `#4262B8` | `#A9BCDF` | **文字档**：链接、按钮文字、强调图标 |
| `--brand-fill` | `#4E71C6` | `#4E71C6` | **填充档**：FAB、开关轨道（常规大面积/选中填充已改走品牌渐变，见下） |
| `--brand-fill-strong` | `#3D549E` | `#3D549E` | 填充 hover / 按下 |
| `--brand-soft` | `#CFDAF6` | `#243046` | 选中填充（chip / tab / avatar 实色） |
| `--brand-soft-ink` | `#3955A0` | `#A9BCDF` | **选中态文字/图标**（亮色 = brand 80% + #14203F 20%） |
| `--brand-softer` | `#EDF1FC` | `#1B2536` | 浅底上的品牌 hover 实色 |
| `--brand-hover-bg` | `rgba(66,98,184,.10)` | `rgba(169,188,223,.10)` | 文本按钮 hover：半透明，随底材自适应 |
| `--on-brand` | `#FFFFFF` | `#FFFFFF` | 品牌填充上的文字 |
| `--brand-2` | `#35A3E5` | `#4FA8E8` | 天蓝，仅装饰，不作文字 |
| `--grad-a` | `#4FA8E8` | `#5CB2F0` | 品牌渐变起（logo/叙事/滑块激活） |
| `--grad-b` | `#8B7FF0` | `#9D8CF5` | 品牌渐变止（滑块激活、单选/复选选中底） |

### 选中态契约

- **实色场景**（白色卡片上的 chip、tab、avatar、图标按钮）：`background: var(--brand-soft)` + `color: var(--brand-soft-ink)`。
- **实心选中**（单选/复选 mark、半选横杠）：135° 品牌微渐变 `linear-gradient(135deg, var(--grad-a), var(--grad-b))`（浅蓝→浅紫，与 Logo/滑块同源，面积小渐变不明显、有呼吸感）+ `color: var(--on-brand)` 图形；不用 brand-fill 纯色（用户定案：纯色填充显"通用组件库"）。
- **导航场景**（侧栏快捷栏、底部固定项、顶部导航，可能压在透明框架/渐变上）：`background: color-mix(in srgb, var(--brand-soft) 70%, transparent)` + `color: var(--brand-soft-ink)`。
- **不加描边、不加内阴影**；边界只靠填充与底材的色差。
- 对比度：`brand-soft-ink` 在 `brand-soft` 上 **4.7–5.0**（AA）。

### Hover 契约

- 文本按钮（`.btn`）：`background: var(--brand-hover-bg)` + `color: var(--brand-soft-ink)`。
  - 白卡片上合成约 `#ECEFF8`；弹窗渐变面板上合成约 `#D4DBF3`，始终比底材深一档。
- 次级按钮（`.tone-plain`）在弹窗/抽屉/底部面板内：`color-mix(in srgb, var(--ink) 8%, transparent)`，避免实色灰在蓝紫面板上发脏。
- 危险按钮 hover 仍用 `--danger-soft`。

## 5. 状态色 Status

| Token | 亮色 | 暗色 | Soft（亮 / 暗） |
|---|---|---|---|
| `--success` / `--success-soft` | = `var(--online)` | = `var(--online)` | = `var(--online-soft)`（同一个绿的语义别名，2026-11-14 统一；完成状态文字已中性化，不再承担文字对比度） |
| `--warning` / `--warning-soft` | `#8F5B08` | `#E2A84F` | `#FBF1DE` / `#33270F` |
| `--danger` / `--danger-soft` | `#B1423F` | `#F0918A` | `#FBE9E7` / `#3A1F1D` |
| `--info` / `--info-soft` | `#175E9E` | `#7FB8E8` | `#E3F0FA` / `#16293A` |
| `--online` | `#4CAF50` | `#82C785` | 全 UI 唯一状态绿：在线图标 / 完成对勾 / toast / 徽标（2026-11-14 用户指定绿；亮色压浅底 ≈2.4–2.5，例外见 §13） |
| `--online-soft` | `#E6F3E6` | `#16301E` | 在线图标容器底（用户指定淡绿方块底） |

## 6. 遮罩、毛玻璃与浮层材质

| Token | 亮色 | 暗色 | 说明 |
|---|---|---|---|
| `--scrim` | `rgba(0,0,0,.10)` | `rgba(0,0,0,.10)` | 遮罩底色 |
| `--scrim-blur` | `10px` | `10px` | 抽屉/底部面板遮罩模糊 |
| `--scrim-blur-dialog` | `5px` | `5px` | 弹窗遮罩模糊 |
| `--glass-bg` | `rgba(247,250,253,.22)` | `rgba(22,30,38,.22)` | 菜单、Popover、toast、悬浮条 |
| `--card-glass-bg` | `rgba(255,255,255,.40)` | `rgba(36,41,47,.40)` | 卡片毛玻璃底：比浮层更实，保证正文可读；模糊/饱和度复用 `--glass-blur` / `--glass-saturate` |
| `--glass-border` | `rgba(255,255,255,.22)` | `rgba(255,255,255,.22)` | **保留但未使用**；默认不描边 |
| `--glass-blur` | `20px` | `20px` | 毛玻璃模糊半径 |
| `--glass-blur-sm` | `10px` | `10px` | 紧凑玻璃层小档（底部导航悬浮条）：20px 柔焦在 mesh 底上磨砂不可辨（2026-11-21 用户 F12 定档） |
| `--glass-saturate` | `1.5` | `1.5` | 毛玻璃饱和度 |

**层级关系（重要）**

- 弹窗：**遮罩是毛玻璃**（scrim blur 5px），**面板自身也是毛玻璃**——85% 半透明渐变 + blur 5px（亮色 `rgba(240,245,251,.85) → rgba(232,238,250,.85)`，暗色 `rgba(46,52,62,.85) → rgba(38,42,53,.85)`；2026-11-15 用户 F12 定档，由实色微渐变改为毛玻璃）。
- 抽屉/底部面板：遮罩 blur 10px，**内容面板是实色微渐变**（亮色 `#FFFFFF → #EEF2FB`，暗色 `#2E343E → #262A35`；2026-11-14 二次调档：面板退出界面蓝紫家族）。面板不再叠加 `backdrop-filter`。
- 菜单、Popover、toast、悬浮操作条：面板本身是毛玻璃（`--glass-bg` + blur 20px）。
- 卡片：默认实色 `--surface`；需要透出 mesh 的内容卡用 `--card-glass-bg` + blur 20px（40% 表面色，正文可读性优先）。
- **毛玻璃总开关（评审模式）**：`html.glass-off`（useGlass，持久化 `cs-glass`，URL 参数 `glass=0|1` 优先）一键关闭全部 `backdrop-filter`；覆盖块在 `tokens.css` 末尾——半透明底退化引用既有 token（`--glass-bg`/`--card-glass-bg` → `--surface`，弹窗面板 → 抽屉同款实色微渐变），遮罩加深为 `.35` 保可读，窗口框架在 sidebar.css 退 `--surface-2`。不改动上表任何定案值，移除类即恢复。

## 7. 开关 Switch

| Token | 亮色 | 暗色 |
|---|---|---|
| `--switch-track-off` | `#E3E7ED` | `#2E343B` |
| `--switch-knob-off` | `#616D7B` | `#99A3AF` |
| `--switch-track-on` | `var(--brand-fill)` | `var(--brand-fill)` |
| `--switch-knob-on` | `#FFFFFF` | `#FFFFFF` |

交互：点击立即切换；异步档点击先把圆钮/轨道/进度弧落到目标态，失败才 250ms 回弹并闪红；
圆钮可拖拽——拖动中越过轨道中点即预览目标色（不提交），过中点松手等同一次点击取反，
拖回原侧松手只回弹。

## 8. 交互态 State

| Token | 亮色 | 暗色 | 用途 |
|---|---|---|---|
| `--state-hover` | `rgba(31,35,41,.06)` | `rgba(255,255,255,.08)` | 中性 hover（图标按钮、菜单项） |
| `--state-pressed` | `rgba(31,35,41,.10)` | `rgba(255,255,255,.12)` | 中性按下 |
| `--sheen` | `rgba(255,255,255,.45)` | `rgba(255,255,255,.07)` | 骨架屏扫光 |

## 9. 演示舞台 Stage / Mesh

| Token | 亮色 | 暗色 | 说明 |
|---|---|---|---|
| `--stage-base` | `#F0F5FB` | `#0B0F16` | 兜底底色 |
| `--stage-cyan` | `rgba(79,168,232,.34)` | `rgba(79,168,232,.16)` | 左上光晕（grad-a 同源） |
| `--stage-violet` | `rgba(139,127,240,.28)` | `rgba(139,127,240,.14)` | 中部蓝紫光晕（grad-b 同源） |
| `--stage-blue` | `rgba(37,99,235,.20)` | `rgba(37,99,235,.14)` | 右下主蓝光晕 |
| `--mesh-glow` | 三组 radial-gradient 组合 | 同结构 | 页面 `body::before` 与窗口 `.mesh-bg::before` 共用，模糊 72px / 48px |

## 10. 字体 Type

| Token | 值 | 用途 |
|---|---|---|
| `--font-ui` | Inter Variable → Segoe UI → Microsoft YaHei UI → PingFang SC | UI 正文 |
| `--font-mono` | Cascadia Code → JetBrains Mono → SF Mono → Consolas | 路径、包名、代码 |
| `--fs-100` | 12px | 辅助说明、徽标 |
| `--fs-200` | 13px | 次级正文、列表副行 |
| `--fs-300` | 14px | 正文 |
| `--fs-400` | 16px | 卡片标题、小节标题 |
| `--fs-500` | 20px | 页面标题 |
| `--fs-600` | 26px | 展示标题 |
| `--fs-700` | 34px | 大标题（仅索引页叙事） |
| `--lh-tight` | 1.25 | 大标题 |
| `--lh-snug` | 1.4 | 小标题 |
| `--lh-normal` | 1.55 | 正文 |
| `--fw-regular` / `medium` / `semibold` / `bold` | 400 / 500 / 600 / 700 | 字重 |

## 11. 间距、圆角、图标、层级

### 间距（4 的倍数）

`--sp-1` 4 · `--sp-2` 8 · `--sp-3` 12 · `--sp-4` 16 · `--sp-5` 20 ·
`--sp-6` 24 · `--sp-8` 32 · `--sp-10` 40 · `--sp-12` 48

### 圆角

| Token | 值 | 用途 |
|---|---|---|
| `--r-sm` | 6px | 徽标、色样、输入内块 |
| `--r` | 8px | 卡片、菜单、按钮 |
| `--r-lg` | 12px | 窗口容器外框 |
| `--r-overlay` | `var(--r-lg)` | 浮层容器（弹窗/抽屉/底部面板）；角色独立于窗口外框，可单独调整 |
| `--r-xl` | 16px | FAB |
| `--r-full` | 999px | 胶囊、头像、圆点 |

### 卡片

内容卡片统一走 `CCard`，不再在页面里手写底色/圆角/内边距；色样、阴影演示等文档瓦片除外。

| 项 | 规格 | 说明 |
|---|---|---|
| 圆角 | `--r`（8px） | 与菜单、按钮同档；`--r-lg` 只给窗口/浮层 |
| 内容卡内边距 | `--sp-3`（12px） | 默认档（`padding="md"`） |
| 紧凑行卡内边距 | `--sp-2`（8px） | 固定高度的历史卡等（`padding="sm"`） |
| 分组列表卡内边距 | 0 | 行自管留白（`padding="none"`），hover 可贴到卡边 |
| 卡间距 | `--sp-3`（12px） | 列表、网格、文档卡片一致 |
| 材质 | `plain` / `glass` | plain = `--surface`；glass = `--card-glass-bg` + blur 20px / saturate 1.5 |
| 交互 | `ripple` + 三个事件 | `ripple` 开关水波纹；`@click` / `@long-press` / `@contextmenu`；长按 500ms 触发并吞掉 click |

### 图标

`--icon-sm` 16 · `--icon` 20 · `--icon-lg` 24

### 层级 Z-index

`--z-sticky` 10 · `--z-nav` 20 · `--z-dropdown` 100 · `--z-drawer` 200 ·
`--z-modal` 300 · `--z-toast` 400

### 布局规格（设计值，非 CSS 变量）

桌面窗口 1000×600 · 小屏窗口 470×800 · 侧栏 240 / 64（折叠）·
断点 960 / 560（媒体查询值，不能写成 CSS 变量）

## 12. 阴影与动效

### 阴影（仅悬浮层）

| Token | 值（亮色） |
|---|---|
| `--shadow-pop` | `0 4px 12px rgba(16,24,36,.12), 0 12px 32px rgba(16,24,36,.10)` |
| `--shadow-overlay` | `0 8px 20px rgba(16,24,36,.14), 0 24px 56px rgba(16,24,36,.18)` |
| `--shadow-window` | `0 16px 48px rgba(13,32,64,.16), 0 2px 8px rgba(13,32,64,.08)` |

暗色阴影为纯黑、更高不透明度：pop `.45/.40`，overlay `.50/.55`，window `.55/.35`。

### 动效

| Token | 值 | 用途 |
|---|---|---|
| `--dur-micro` | 150ms | hover / 按下 / 复选 |
| `--dur-micro-lg` | 200ms | toast、chip 选中 |
| `--dur-trans` | 250ms | 菜单/浮层浮现 |
| `--dur-trans-lg` | 300ms | 抽屉滑入 |
| `--dur-page` | 350ms | 页面切换 |
| `--dur-indicator` | 350ms | 分段/页签指示器 |
| `--dur-ripple` | 500ms | 水波纹 |
| `--ease` | `cubic-bezier(.2,.8,.2,1)` | 标准缓动 |
| `--ease-inout` | `cubic-bezier(.4,0,.2,1)` | 进出场 |
| `--ease-pop` | `cubic-bezier(.34,1.56,.64,1)` | 回弹（仅选中/勾选） |

## 13. 无障碍预算（WCAG AA）

亮色：
`ink/surface 15.8` · `ink-2/surface 7.1` · `muted/surface 5.3` · `brand/surface 5.7` ·
`brand-soft-ink/brand-soft 4.7–5.0` · `on-brand/brand-fill 4.7` · `on-brand/fill-strong 7.1` ·
`warning/soft 5.1` · `danger/soft 4.8` · `info/soft 5.8`。

暗色：`ink/surface 12+` · `brand/surface 7.6` · `on-brand/brand-fill 5.0` · 状态色 6+。

规则：
- 正文与按钮文字 ≥ 4.5:1；图形/开关轨道 ≥ 3:1。
- 半透明填充的对比度按**合成后的颜色**计算，不能只看 token 原值。
- **已定案的例外（2026-11，用户按观感接受）**：品牌渐变激活/选中色（滑块轨道/圆点、单选/复选 mark）白图形对渐变浅端 ≈2.4–3.3，渐变对浅轨道 ≈2.2–2.8，低于图形 3:1 预算；收紧需给亮色端加深或新增深档渐变 token。
- **已定案的例外（2026-11-14，用户指定色）**：设备在线图标 `--online`（#4CAF50）压 `--online-soft`（#E6F3E6）≈2.43:1，低于图形 3:1 预算；在线/离线的区分同时依赖离线整卡降灰的明度差，不单靠该图标的对比度。完成对勾、徽标文字、toast/达标指示等也统一用此绿（亮色对浅底/框架 ≈2.4–2.5）；「同步/传输完成」文案已中性化（muted/ink-2），绿只留在图形。
- **品牌身份色（bc-*，自动生成）**：simple-icons 官方色中的绿（Android #3DDC84 / WeChat #07C160 / Spotify #1DB954）仅用于来源 app 品牌标与图标页展示——是第三方身份色，不并入状态绿家族，不做统一。

## 14. 遗留与清理

| 项 | 状态 | 处理 |
|---|---|---|
| `--panel-bg` | 仅侧栏框架使用 | 新代码禁止用于弹窗；后续可改名 `--frame-bg` |
| `--glass-border` | 未使用 | 保留占位；若要启用需先修改“不描边”规则 |
| `--shadow-pop-c/a1/a2`、`--glass-bg-c` | 插值辅助三元组 | 仅供顶栏滚动进度等计算，不直接当色值用 |
| ColorTuner | 纯运行时 | 不读写 localStorage；刷新还原；不得把运行时值当作设计定案 |

## 15. 变更流程

1. 先在 `tokens.css` 增加/修改 token，并同步暗色值。
2. 在本文件登记语义、取值、对比度与使用约束。
3. 更新设计系统页对应小节（色卡/对比度/状态演示）。
4. 若涉及设计原则或跨端映射，更新 `design.md`。
5. 视觉验证通过后才算定案；ColorTuner 的临时调整不进入提交。
