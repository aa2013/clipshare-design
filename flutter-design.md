# Flutter 移植设计准则

## 基本准则

1. 只移植纯组件内容。
2. 材质效果（渐变/毛玻璃）统一开关：所有支持的组件在设计中都能统一启用/关闭，
   通过主题上下文/组件自身参数控制（自身 > 主题上下文优先级），
   关闭时按「降级定义」回退。
3. 动画：Flutter 自带的直接用不造轮子（如环形进度条）；
   不确定的先询问确认，不得擅自决定。
4. Web 原型的主题不能完全覆盖 Flutter 的主题设置，用 `ThemeExtension` 扩展（见下文）。
5. 主题支持外部配置：提供主题配置类，切换主题即用其实例数据覆盖主题内容。
6. 可点击内容默认支持水波纹（含卡片）：传了点击回调就启用，没传就不启用；
   hover 遵循平台默认行为（桌面端有 hover，移动端没有）。
7. 支持现场设计（等同 Web 原型的运行时调色盘）与导出 JSON，导出 JSON 带版本号。
8. 主题相关禁止硬编码，必须从主题读。
9. 扩展主题/组件命名以 C 开头（指代 ClipShare）。
10. 代码规范：优先复用，不写重复冗余代码；不把多个类写进同一文件（强相关派生类除外）；
    代码结构职责分明。
11. 注释规范：统一英文，最简洁描述，不写解释性/废话注释。

## 降级定义

材质开关关闭后的回退形态（对齐 Web `glass-off` 覆盖块）：

- **关毛玻璃**：`--glass-bg` / `--card-glass-bg` → `--surface`；
  弹窗面板 → 抽屉同款实色微渐变；遮罩加深至 `.35`；窗口框架 → `--surface-2`。
- **关渐变**：渐变底回退实色——品牌填充类取 `brand-fill` 基色，
  弹窗/抽屉面板取渐变首端色。

## 扩展主题

Web 原型的 CSS 变量体系与 Flutter 的 Material Theme 并不是一一对应的。Flutter 的
`ThemeData` 主要覆盖 Material Design 规范内的颜色、字体等，而自定义的 CSS 变量
（如品牌色、特殊圆角、阴影、间距）很可能没有现成的槽位。

**不要试图把所有 CSS 变量硬塞进 `ThemeData` 的标准字段，而是用 `ThemeExtension`
建立一套与 CSS 变量同构的强类型主题层，让 Flutter 主题“包裹”你的设计系统，
而不是反过来扭曲它。**

写扩展主题前必须先调研检查 `ThemeData` 字段，避免因版本更新导致字段废弃/新增而不知。

### 总体策略：用 ThemeExtension 承载 CSS 变量

`ThemeExtension` 是 Flutter 官方提供的扩展机制，允许你在 `ThemeData` 中注入任意自定义
的主题数据，并且完整支持亮暗切换、动画过渡（`lerp`）和类型安全访问。可以把它理解为
“Flutter 主题系统里的自定义 token 容器”。

具体做法：

1. **按语义分组定义扩展类**。不要把所有变量塞进一个类。比如 `AppColors` 放品牌色和
   语义色（success/warning/info），`AppRadii` 放圆角尺度，`AppShadows` 放阴影，
   `AppSpacings` 放间距。
2. **每个扩展类继承 `ThemeExtension<T>`**，必须实现 `copyWith` 和 `lerp`。
   `lerp` 是主题切换动画流畅的关键，Flutter 会在主题变化时调用它来插值。
3. **在 `ThemeData` 的 `extensions` 列表中注册**亮色和暗色两套实例。
4. **在 Widget 中通过 `Theme.of(context).extension<AppColors>()!` 读取**，
   **更建议**写一个 `BuildContext` 扩展方法让调用更简洁。

### 关键落地步骤

**第一步：把 CSS 变量分类映射**

先梳理原型里的 CSS 变量，分成两类：

- **能映射到 `ColorScheme` 的**：角色与 Material 语义重合（背景、表面、主色、错误色等）
  优先填入 `ColorScheme`，Material 组件自动使用，减少适配；
  具体映射按 `design.md` 第五节「Flutter 移植注意事项」的 ColorScheme 映射执行。
- **无法映射的**：品牌辅助色、特殊语义色（success/warning/info）、非标准圆角、
  自定义阴影、间距尺度等，全部放入 `ThemeExtension`。

**第二步：手写默认主题**

以 `tokens.md` 为基准手写亮暗两套默认主题实例（具体色值取 `tokens.css` 定案值）。

**第三步：组件消费时必须坚持“从主题读，不硬编码”**

所有自定义 Widget 的样式参数都从 `ThemeExtension` 取，不在 Widget 内部写死颜色或尺寸。
可以写一个扩展方法简化调用：

```dart
extension ThemeX on BuildContext {
  AppColors get appColors => Theme.of(this).extension<AppColors>()!;
  AppRadii get appRadii => Theme.of(this).extension<AppRadii>()!;
}
```

然后组件里写 `context.appColors.brandAccent` 或 `context.appRadii.card`。

### 需要留意的坑

**不要用 `CustomPainter` 去“模拟”主题系统**，那是用于绘制不规则图形、渐变背景、
自定义动画的，与主题 token 管理是两个维度的问题。CSS 变量本质是设计 token，
应该用 `ThemeExtension` 管理，而不是靠画布绘制来绕过主题体系。

**亮暗模式要成对定义**。每个 `ThemeExtension` 类都提供 `light` 和 `dark` 两个静态实例，
在 `MaterialApp` 的 `theme` 和 `darkTheme` 中分别注册。如果某个变量在暗色下不变，
就在两个实例里给相同的值，保持一致性。

**给扩展类留好 fallback**。如果某个页面或组件在缺少扩展时不应崩溃，读取时用 `??`
提供默认值；但如果 App 全局注册了扩展，用 `!` 断言更安全，能尽早发现配置遗漏。

**`lerp` 端点用预计算后的 ARGB**。原型大量组合色（`brand-hover-bg`、弹窗渐变端点等
`color-mix()` 产物）在主题构建期预计算为 ARGB，`lerp` 以预计算值为端点插值，
不在插值时现场混色，否则亮暗切换动画的中间帧会偏离设计。

**透明度渐变端点不用 `Colors.transparent`**。Dart 的 `Color.lerp` 是逐通道插值
（非预乘），`Colors.transparent` 的 RGB 是黑，从它起步的进/出过渡中间帧会在
浅色面上合成出深灰——hover 底、聚焦描边等会闪一帧暗色（CSS 预乘插值无此问题，
属移植差异）。端点改用目标色同 RGB 的 `withValues(alpha: 0)`，只动 alpha。

### 一个最小示例结构

```
lib/theme/
  app_colors.dart      // class AppColors extends ThemeExtension<AppColors>
  app_radii.dart       // class AppRadii extends ThemeExtension<AppRadii>
  app_shadows.dart     // class AppShadows extends ThemeExtension<AppShadows>
  app_theme.dart       // 组装 ThemeData，注册 extensions
```

`AppColors` 里除了标准 `ColorScheme` 覆盖不到的色，也可以保留一份对 `ColorScheme`
的引用，方便需要 Material 语义色时直接取。

这样设计之后，你的 Web CSS 变量就变成了一套 Flutter 原生的、类型安全的、支持亮暗
切换动画的设计系统底座，后续无论是维护还是扩展组件，都不会再受限于 `ThemeData`
的标准字段了。
