# UI 重设计原型走查（无图片通路 · 静态与数值审查）

审查对象：`design/ui-redesign/`，8 个 HTML 页 + `assets/styles.css`（3393 行）+ `assets/app.js`（445 行）。

审查方式说明：本机 Qoder 读取任何图片都会让 CLI daemon SIGSEGV（见 `../../qoder-image-crash-report.md`），所以本次不看截图，改用可计算的静态检查——类名覆盖率、色值与 WCAG 对比度、字号分布、表单与键盘可达性、链接与选择器完整性。**能看出结构、数值、可达性问题，看不出真实观感**（错位、间距节奏、视觉层级是否舒服），后者仍需你目视或修复图片通路。

## 结论摘要

原型整体质量不错：8 页零"用了但 CSS 没定义"的类，页内 id 无重复，viewport meta 全页一致，导航 7 页互相链接完整，还做了 `prefers-reduced-motion`。需要你优先处理的是三件事：状态色对比度普遍不达 WCAG AA（这与"告警/工单状态色"这一核心主张直接冲突）、字号体系与"大字号"原则矛盾、可点击元素普遍没有键盘与无障碍支持。

## P1 · 语义状态色不达 AA

CSS 里能配对出前景/背景的规则共 35 处对比度低于 4.5:1，且集中在最该被看清的状态标签上：

| 用途 | 色值组合 | 实测 | AA 要求 |
| --- | --- | --- | --- |
| 告警/危险标签 | `#d8514d` on `#fdecea` | 3.53:1 | 4.5:1 |
| 预警/琥珀文字 | `#c98117` on `#fcf3e0` | 2.87:1 | 4.5:1 |
| 在线/成功标签 | `#2c9467` on `#e8f6ee` | 3.40:1 | 4.5:1 |
| 次级说明文字 | `#708480` on `#eef2f0` | 3.51:1 | 4.5:1 |
| 琥珀底白字（82×82 图标容器） | `#ffffff` on `#edb45a` | 1.86:1 | 3:1（大号）也不达 |

保持色相、只压暗到刚好达标的替代值（已按 WCAG 公式算好，可直接替换 token）：

```
--c-danger   #d8514d → #b1423f   on #fdecea = 4.94:1
--c-accent-strong #c98117 → #986211  on #fcf3e0 = 4.65:1
--c-success  #2c9467 → #247954   on #e8f6ee = 4.79:1
--c-muted    #708480 → #5b6c68   on #eef2f0 = 4.91:1
琥珀底白字：背景 #edb45a → #896834（白字 5.13:1），或保留琥珀底、文字改 #4a3308
```

`#d8514d / #2c9467 / #e7a03a` 这几个原始色值仍可保留用于实心块、图标、边框（非文本元素只需 3:1），要改的只是"用作文字颜色时"的那几个变量。

## P1 · 字号体系与"大字号"原则冲突

`index.html` 里写的原则是"大字号、兼顾 1024px 管理端与大屏值班"，实现数据是反的：

CSS 里存在 27 个离散字号档（9、9.5、10、10.5、11、11.5、12 … 42px），没有类型阶梯；`<12px` 在 CSS 中出现 119 次，HTML 内联再补 51 次。9px 规则落在 `.chart-axis-label`、`.status-cell .s-note`、`.device-stat span`、`.info-grid span`、`.tile-cell .t-note`、`.map-label` 等 10 处——都是值班时真正要读的辅助信息。更集中的一致性问题是 `elder-list.html`：单页 34 处内联 `<11.5px`。

建议先定一套 6 档阶梯（例如 12 / 13 / 15 / 18 / 24 / 32），把 9–11.5px 这五档全部收进 12px 下限——照护值班场景 + 长时间盯屏，12px 是可读性的地板而不是地板以下。

## P1 · 可点击元素普遍缺键盘与无障碍支持

按类名匹配出 69 个交互候选元素（`tab`、`clickable`、`card-link`、`row-link` 等），带 `role` 或 `tabindex` 的是 0 个，分布：人员列表 15、工单 15、告警中心 14、人员档案 12、首页 10、设备 3。

焦点样式同样不足：全 CSS 只有 6 处 `:focus`、1 处 `:focus-visible`，另有 3 处 `outline: none`。也就是说这些标签页、可点击卡片和表格行只响应鼠标，Tab 走不到、屏幕阅读器读不出。

另外 `.sr-only` 在 CSS 里定义了却没有任何页面使用，等于放弃了现成的无障碍文本出口；表单侧有若干输入框只靠 placeholder 表意（`elder-list.html` 8 个输入框里 6 个、`devices.html` 5 个里 3 个、`login.html` 3 个里 2 个）。

## P2 · 色板漂移

48 个 CSS 变量之外，`styles.css` 里散落 121 个不同 hex，HTML 内联还另有 43 个 hex 在 CSS 中从未定义，其中一批是主色的近似变体：`#1a9182`、`#0b5f57`、`#0b6a60`、`#0d6d63`、`#1f9c86`、`#12877a`。也就是说"照护青"在实现里至少有 6 个不同的青。`index.html` 的色板卡片宣称 `#0E7A6E`，而页面缩略图渐变里用的是另外几个值。建议把内联色一律换成 `var(--c-*)`，并让色板卡片直接引用变量而不是硬写 hex。

## P2 · 内联样式规模

`style="` 共 633 处：`index.html` 216、`elder-detail.html` 120、`devices.html` 79、`elder-list.html` 69、`workorders.html` 65、`alarm-center.html` 53、`home.html` 31、`login.html` 1。作为高保真原型可以接受，但这批内联样式基本无法映射到项目里的组件，落地阶段要抽成类；`index.html` 的 7 张缩略图纯装饰、不进生产，建议在文件头注明"preview only"以免被当成参考实现照抄。

## P2 · 已定义但没有内容的状态

CSS 定义了却无页面使用的类有 30 个，其中几个指向缺失的界面状态：`.empty`（空状态）、`.bulk-bar`（批量操作条）、`.section-head/-title/-desc`、`.grid` 系列的 `.col-3/.col-5/.col-6/.col-7`、`.nowrap`、`.spacer`、`.safe`、`.slate`。`index.html` 宣称"多条件筛选、批量导入导出"，但列表页没有空状态和批量条的实例，筛选无结果时的界面目前是设计空白；`.is-collapsed` 由 `app.js` 引用但页面里不存在，侧栏收起态只存在于脚本假设中。

## P3 · 深链与固定宽度

6 个页面用 `workorders.html#board` 深链到工单看板，但 `workorders.html` 内没有 `id="board"` 元素——切换靠 `app.js` 读 `location.hash` 匹配 `[data-tab="board"]`（该值确实存在）。所以 JS 未加载或报错时，这些链接只会落在页面顶部而不会切到看板，缺一个原生锚点回退。响应式方面 CSS 有 1360 / 1180 / 1024 / 860 四个断点，但同时存在 27 处 `width: <3位数>px` 固定宽度，1024px 以下是否真的不破版无法从静态检查得出，需要你在那个宽度下目视确认。

## 需要你目视确认的（本次方法覆盖不到）

真实排版观感、图标一致性（`app.js` 用内联 SVG symbol 注入，需渲染后才知道有没有缺图标）、1024px 与大屏下的实际破版、以及首屏"谁需要现在处理"是否真的跳出来。这三项要么你在浏览器里看一眼，要么等图片通路修好后我用截图走查。

---

# 第二轮：原型与真实数据模型/接口的对齐

方法：把 8 页里的表头、状态词、动作与字段抽出来，逐个去比对 `db/schema/schema.sql`、`db/seed/data.sql`、`backend/internal/**` 的 DTO 与 `server/router.go` 路由。所有结论都带文件行号，可复核。

## 先说做得对的部分

事件类型词表基本吻合：原型里的跌倒、离床、长时间无活动、SOS/呼救、围栏越界、离线、低电量、防拆，都能对上 `alarm_event.event_type` 的编码（`schema.sql:1164`：`fall/sos/heart_abnormal/geofence_out/geofence_in/no_activity/bed_out/offline/low_battery/tamper/device_fault`）。"响应倒计时"有真实支撑，`alarm_level_config` 就带 `response_minutes`（L1 10 / L2 30 / L3 1440 分钟，`data.sql:295-300`）。设备列表的"电量/信号"两栏对应 `signal_strength`(dBm) 与 `signal_quality`(0-5)（`schema.sql:604,951-952`）。人员列表 8 列大多能映射到 `elder/dto.go:8-53`。详情页的实时定位/轨迹有读接口（`device/repo.go:615` `Tracks`，回溯 7 天）。

最值得一提是工单：原型出现的动作——派单、接单、退回、转派、提交处置、归档、取消——与后端状态机 `service_flow.go:125-347` 的 dispatch/accept/reject/transfer/submit/archive 完全对得上，双视图也有 `/wo/order/board`（`router.go:248-258`）兜住。这块不用改结构，只欠用词。

## P1 · 原型有画面、后端没有数据源

| 原型元素 | 后端现状 | 结论 |
| --- | --- | --- |
| 告警列表首列"级别"+ 分级筛选 | `alarm.Event` 无 `alarmLevel`，`PageReq` 也无级别过滤参数（`alarm/dto.go:4-19`、`:21-32`） | 库表有 `alarm_level`（`schema.sql:1167`）与 L1/L2/L3 字典（`data.sql:391-393`），只是接口没透出。落地前要加字段 + 过滤参数 |
| 告警状态"待认领/已认领/处置中/已关闭" | 接口只回 `handleType`：未处理/测试/误报/报警/处理/已处理（`iotenum/iotenum.go:5-9`、`alarm/presenter.go:20-41`） | 原型用的是库表口径（`schema.sql:1174` `handle_status 0-待认领…4-已关闭`），两套枚举并存且接口那套不含"认领"概念。需要收敛；建议透出 `handle_status`，它已有索引 `idx_level_status`（`schema.sql:1200`）支撑查询 |
| 详情页体征趋势（心率/血氧/体温/血压/步数）、告警详情体征卡 | 写入链路完整（`ingest/dto.go:23-53` → `repo.go:123` INSERT `ts_vital`），但全仓没有任何 `ts_vital` 的 SELECT | 趋势图目前没有数据源，需要新增按时间分桶的读取接口；这不是前端能绕过去的 |
| 首页"处置趋势""网格排行" | 聚合只有 `/iot/alarm/get-count-by-event-type`（`router.go:193`）与设备侧 `device-count-group-by-type/status`、`device-alarm-count`（`:301-304`） | 缺时间序列趋势与按网格/部门的告警排行两类聚合接口 |
| 登录页短信验证码登录（`app.js` 的 `data-sms-login`、`#loginMobile`） | 路由只有 `/system/auth/login`（`router.go:79`），未见短信/验证码接口 | 要么砍掉这条登录路径，要么补短信通道（需求侧外部通知渠道本就在缺口清单里） |
| 列表"关注级别"列、详情"一级关注" | 无风险等级字段；只有 `elder_tag.alarm_level_offset` = -1/0/1 提级与 `tag_category=risk`（`schema.sql:476,479`） | 原型把"标签加权"画成了"分级"。短期可按标签呈现，长期要定字段口径 |

## P2 · 用词与字典不一致（改词即可，但必须改）

工单状态：原型写"处置中"（`workorders.html` 9 处）与"已关闭"（2 处），后端枚举是 `1 待派单 / 2 已派单 / 3 处理中 / 4 已处置 / 5 已归档 / 9 已取消`（`workorder/dto.go:7-8`）。把"处置中"改"处理中"、"已关闭"改"已归档"或"已取消"即可对齐。

设备类型：招标清单只有智能手环与红外监测仪两类，字典 `device_type` 已收敛为 `1-智能手环`、`2-红外探测器`。原型台账里的"燃气报警器""智能水表""智能血压计"不在供货范围内，不实现。

雷达品类缺位：`ctwing` 已做雷达北向接入（`gateway/ctwing/store.go:159` 有 `radar_reset`，commit `0352edb`）。但雷达不在招标供货清单内，设备字典已收敛为手环与红外两类，雷达不再作为平台设备类型；北向能力保留，UI 不展示。

导入/导出文案：导出 16 列（含"标签""创建时间"，`elder/export.go:16-19`，上限 5000 行），导入 14 列（不含"标签"，多"健康备注/备注"，`elder/import.go:19-22`，上限 500 行 / 5 MB）。原型的导入模板说明没有体现"标签不可通过导入回填"和这两个上限，`elder-list.html` 的批量相关 toast 文案建议补上具体限制。

## 顺带发现（不属于原型，但影响评审基准）

需求文档的状态与代码已经不同步：`功能需求规格说明书.md:360` 仍写人员档案"导入导出待补"、`:1771` 写完成度"约 70%"，而导入导出在 commit `ce60823` 已实现。以 V3.1"只改状态，不改需求"的校准口径（`:22-23`）看，这类残留会误导原型评审时的取舍判断。

---

# 第三轮：图标链路与模块覆盖度

## 图标链路是完整的（静态验证）

`app.js` 用一个 `icons` 对象在运行时生成 `<symbol id="i-*">` 雪碧图（60 个图标）。比对结果：HTML 里 55 处 `<use href="#i-...">` 全部命中定义，不存在引用了却没有绘制的图标；只有 5 个定义了没被引用——`arrowDown`、`chevronLeft`、`eyeOff`、`pill`、`utensils`。第一轮里"图标是否缺件需要渲染后才能确认"这条，现在可以关闭：**接线上没有缺口**，只剩"画得好不好看"仍需要目视。

`pill`（药丸）和 `utensils`（餐具）这两个没人用的图标是个线索，见下。

## P1 · 定时任务/闹钟模块整体缺席

原型 8 页里"定时任务"和"闹钟"两个词出现 0 次，但这条能力是成体系的：后端已有 `POST /iot/timing-task/page`、`/create`、`DELETE /delete`、`/delete-all`（`backend/internal/server/router.go:320-323`），需求 `FR-DEV-13` 定义了完整的定时任务与闹钟页——名称、时间段（允许跨天）、重复周期、执行方式（立即/延时）、延时秒数、任务内容（紧急呼叫、**服药提醒、喝水提醒**、起床、睡觉提醒）；`FR-TERM-01.9` 还把"服药、喝水、起床、睡觉提醒按人设置并下发至手环"列为 P2、状态"部分实现"。

未使用的 `pill` / `utensils` 图标正好对应服药与喝水提醒，说明画原型时这套图标是备着的，但页面没做。建议要么补一个"提醒与定时任务"页（放在设备台账或人员档案下），要么在 `index.html` 的范围说明里明确写"本期不含定时任务"，避免被当成遗漏。

## P2 · 探访的信息架构与在建前端不一致

原型里"探访"出现 39 次（`elder-detail.html` 18、`elder-list.html` 7、`workorders.html` 7、`home.html` 4），形态是人员档案的标签页加列表列。但项目正在独立建这个模块：新增未跟踪的 `backend/internal/sys/visit/`（handler/service + 测试）和 `frontend/src/views/visit/record/index.vue`，前端路由已注册 `visit/record`（`frontend/src/router/index.js:34`），后端路由尚未挂载。

也就是说原型把探访当作"人员的附属信息"，在建实现把它当作"一级模块"。这个分歧要在评审时定下来，否则原型会持续误导后续页面设计。

## 覆盖度对照（原型 7 页 vs 前端已有 views）

`frontend/src/views/` 实际有 elder、home、install、iot、login、monitor、recharge、system、user、visit、wo、error 十二组。原型覆盖了其中的 home、iot(设备/告警)、wo、elder、login，没有对应画面的还有：`install`（安装）、`recharge`（费用充值）、`system`（系统管理）、`user`（个人中心）、`monitor`、`visit`（探访记录）。

其中 `recharge` 与 `system` 在需求侧状态分别是部分实现/已交付，属于"已有功能、重设计时没画"。如果这套原型的定位是全站重设计，需要补这几页或明确排除范围；如果只定位值班与人员主线，建议在 `index.html` 顶部写清"覆盖范围"，否则容易被当作完整方案评审。

# 第四轮：断点溢出的真实测量（DOM 数值，不碰像素）

方法：`_audit/measure_overflow.js`、`_audit/sweep.js`、`_audit/probe.js`，用 headless Chromium（Playwright 1.64.1 / Chrome for Testing 156）逐档 `setViewportSize`：8 个页面先跑 860/1024/1180/1280/1360/1440/1600/1920，6 个管理端页面再跑 860、900、940、980、1020、1040、1080、1120、1160、1200、1240、1280、1320、1440、1600、1920 共 16 档，只读 `getBoundingClientRect`、`scrollWidth / clientWidth`、`getComputedStyle`，并把每个 `.tab-panel` 全部置为 `is-active` 后一起测量，隐藏标签页也一并覆盖。全程不截图、不产生任何图片字节。原始数据留在 `_audit/dom-overflow.json`、`_audit/sweep.json`、`_audit/sweep-ranges.txt`。

## 先说最关键的结论：页面级横向溢出为 0

全部测量里 `documentElement.scrollWidth - innerWidth` 都是 0，没有任何元素被绘制到视口右边界之外（含 `.tab-panel` 全开的情况）。宽内容都被容器吸收了，没有出现"整页能左右晃"的情况。

## P1 · ≤1024 折叠侧栏把告警计数一起抹掉

`assets/styles.css:2909-2917` 折叠时只给 `.sidebar .nav-item span` 设 `opacity: 0`，但角标本身就是 span（`home.html:33` 的 `<span class="nav-count">LIVE</span>`，规则在 `assets/styles.css:366`）。DOM 实测 860–1020 档：`.sidebar` 的 `scrollWidth` 比 `clientWidth` 多 91–109px，文字仍在占位、被 `overflow: hidden` 裁掉；同时 LIVE 与未读计数在值班端彻底消失。建议折叠态保留 8px 角标圆点，文字改用 `visibility: hidden` 或不渲染。

## P1 · 全站没有任何省略号兜底

整份样式表里 `text-overflow: ellipsis` 出现 0 次，而 `white-space: nowrap` 28 次、`min-width: 0` 16 次。实测确实发生硬截断的文本包括 `.kpi-foot`（1200 档超 5px）、`#alarmHistory`、`#elderTable` 的单元格。文字被切掉时既没有省略号，也没有 `title` 提示。

## P2 · 需要横向滑动，但没有任何滑动提示

- `.detail-tabs`（人员详情 6 个标签）在 1040–1120 超出 64px，容器 `overflow-x: auto` 能滑，但没有滚动条样式、没有左右渐隐、没有键盘滚动提示。
- `.kanban`（工单看板 5 列）在 900–1080 超出 50px，同样只能盲滑。
- 数据表要靠 `.table-wrap` 横向滚动才能看完，且超出量随宽度变化：860 时 `#elderTable` 171px、`#deviceTable` 95px；1040–1120 时 `#alarmHistory` 112/99/59px（人员详情两栏并排最挤的一档）；1200 时 `#deviceTable` 仍有 73px、`#alarmTable` 18px、`#orderTable` 15px；直到 1320 以后才普遍归零。也就是说 8 列表格在常见 1366 笔记本上没问题，但在 1024 管理端与 860 平板上是"必须滑动"而不是"能看完"。

## P3 · 1040 附近是两栏布局的压线区

`elder-detail` 的 `.detail-grid`、`.detail-main`、`#detailPanels`、`.map-canvas` 在 1040 档各超 5px，说明 `assets/styles.css:2901` 那条 290px 侧栏列在 1024–1120 之间刚好顶到边界；这一档建议单列化或把侧栏降到 270px。

## 方法学：纯 CSS 推算的误报率很高

先用不渲染的静态推算（`_audit/overflow_static.py`，解析 823 条规则 + 折叠后 DOM 树）报出 141 条"溢出"，真实布局引擎测到 91 处内部超宽，其中 63 处集中在折叠侧栏里那批 `opacity: 0` 的隐藏文字，内容区只剩 28 处，再剔掉装饰伪元素，值得改的就是上面 4 类。差额主要来自两点：装饰伪元素（`.kpi::after` 在 `assets/styles.css:1085-1093`，`right: -34px`；`.profile-cover`、`.emergency-icon`、`.pin::after` 同类）会把 `scrollWidth` 撑大 34px 却被 `overflow: hidden` 正常吸收；静态模型也无法计算 `auto` / `1fr` 轨道的真实 min-content。这类判断必须落到布局引擎里跑。

另外补一条：`.detail-tabs` 除了 `overflow-x: auto`，还显式写了 `scrollbar-width: none` 和 `.detail-tabs::-webkit-scrollbar { display: none }`（`assets/styles.css:2227-2231`），也就是说人员详情的 6 个标签在 1040–1120 档既能横向溢出、又被刻意藏掉了滚动条，是最容易"以为只有 4 个标签"的一处。

## 本轮新增的运行环境

`~/.cache/ms-playwright` 下新增了 681MB 的 Chromium 浏览器二进制（`frontend/node_modules` 本来就带 playwright 1.64.1，只是没有下载浏览器）。不再需要可以删除该目录；仓库内只新增了 `_audit/` 下 4 个脚本和 5 份测量输出，都是纯文本，可以随时删。

## 仍未覆盖

视觉审美与层次、竖向溢出（滚动高度/折叠面板）、以及一切依赖像素的走查项，仍然需要你本人看。图片通路在 Qoder 修好之前不可用。

---

# 第五轮：换算色、补 4 页值班主线、修可达性缺口

方法：前四轮的数字先逐一复算，再用 headless Chromium 补渲染态测量（`_audit/contrast-rendered.js`、`_audit/contrast-dark.js`）。所有结论都在浏览器里跑过，不是静态推断。新增 4 页：`screen.html`、`visit-records.html`、`workorder-detail.html`、`terminal-monitor.html`。

## 前四轮结论的修正

**第四轮 P1「≤1024 折叠侧栏把告警计数一起抹掉」已不成立。** `styles.css` 现有 `@media (max-width: 1024px)`，`.nav-count` 改成 8px 圆点、`.nav-badge` 改成角标；实测 `sidebar.scrollWidth - clientWidth = 0`，角标正常可见。

**第一轮的对比度结论方向对，量级严重低估。** 它只测了 CSS 里能配对出的 35 处；渲染态实测 363 处不达标，其中 `.nav-count` 的 `LIVE` 是 **1.03:1**（`rgba(226,240,236,.4)` 落在雾面底上），不是"偏低"而是看不见。

**第二轮、第三轮的数据对齐结论全部维持**，本轮不改结构，只补页面。

## 本轮修掉的缺陷

| 缺陷 | 位置 | 处理 |
| --- | --- | --- |
| 6 个 token 文字色不达 AA | `:root` | 改值，色相不变，见下表 |
| `--c-muted-2` 仅 2.57:1 | `:root` | `#94a5a1` → `#5f716d` |
| 侧栏 5 类深底文字 1.03–3.84:1 | `.nav-count` 等 | 统一到 `rgba(226,240,236,.6)` |
| `.btn-primary` / `.btn-danger` / `.avatar-*` 白字 3.0–4.4:1 | 组件 | 压暗渐变，全部 ≥4.5 |
| 侧栏焦点环 3.12:1 | `:focus-visible` | 侧栏内单独换 `#7fd3c2` |
| 当前页活动指示条被裁掉 | `.sidebar { overflow: hidden }` + `left: -12px` | 左移至 -7px，落在内边距内 |
| 页签栏误用 `role="tab"` | 9 页 `.tabbar` | 改 `role="navigation"` + `aria-current="page"` |
| 工单状态词与后端枚举不一致 | `workorders` 等 | 处置中 → 处理中，已关闭 → 已归档 |

换算后的实测值（渲染态）：

| token | 原值 | 新值 | 白底 | 原底 |
| --- | --- | --- | --- | --- |
| `--c-muted` | `#708480` | `#5b6c68` | 5.54:1 | 5.04:1（雾面底） |
| `--c-accent-strong` | `#c98117` | `#986211` | 5.13:1 | 4.65:1（琥珀底） |
| `--c-success` | `#2c9467` | `#247954` | 5.33:1 | 4.79:1（绿底） |
| `--c-danger` | `#d8514d` | `#b1423f` | 5.64:1 | 4.94:1（红底） |
| `--c-warning` | `#d88713` | `#8f5a09` | 5.78:1 | 5.24:1（琥珀底） |
| `--c-info` | `#327b9e` | `#2b6d8d` | 5.71:1 | 5.11:1（蓝底） |

结果：亮底不达标 363 → **0**；深底 11 项全部通过。

## 新增 4 页的设计要点

**`screen.html` 必须自建暗色变量。** 新 token 都是按白底算的，直接丢进深色大屏会全部失效（`#5b6c68` 放到 `#0a2425` 上只有 2 点几）。因此大屏单独一套 `--screen-*`，只复用组件骨架不复用颜色。

**大屏点位标签要绝对定位。** 用 flex 把文字排在点旁边时，`transform: translate(-50%)` 会把点按"点+文字"的总宽度居中，点就落到标签左侧去了。标签改 `position: absolute` 后点才对准坐标。

**`workorder-detail.html` 按需求文档写状态机**（待派单/已派单/处理中/已处置/已归档），没有沿用旧页的"处置中/已关闭"。旧页在第五轮一并改了词。

**`terminal-monitor.html` 里的雷达卡片已移除。** 毫米波雷达不在招标供货清单内，字典不再保留该类型；`ctwing` 北向的 `radar_reset`（`gateway/ctwing/store.go:159`）仅作下行能力保留，页面上不再展示。

**`visit-records.html` 的逾期口径写在卡片副标题里**：按人员标签的应访频次推算。不给口径的"逾期 37 人"无法复核。

## 仍未覆盖

- **字号阶梯没动。** CSS 仍 27 档、`<12px` 121 处；`elder-list.html` 内联 `<12px` 34 处。新页没有新增内联字号，旧页照旧。
- **页签栏接近满。** 1366 下 8 个页签占 1153px（栏宽 1366），再加页面就得折叠。
- **内联样式规模未减。** `index.html` 216 处主要来自 7 张缩略图，本轮新增 4 张同样只用内联装饰，不构成实现参考。
- **视觉审美、竖向节奏、图标手感**仍需要人眼看。图片通路问题未修，本轮靠截图自查时也是临时用 Playwright 输出。
