# 这是flutter移植时参考的设计准则文档

## 基本准则

1. 只移植纯组件内容
2. 所有支持渐变的组件在设计时都能够统一启用/关闭渐变效果，例如通过主题上下文/组件自身参数（自身>主题上下文优先级）
2. 所有支持毛玻璃的组件在设计时都能够统一启用/关闭毛玻璃效果，例如通过主题上下文/组件自身参数（自身>主题上下文优先级）
3. 部分动画是flutter自身就携带的，例如环形进度条，那么就使用flutter自身的不要造轮子，其他的不确定的就询问确认好，不得擅自决定
4. 当前使用的是 Web 做的原型设计，可能部分主题不能完全覆盖Flutter的主题设置，所以你可能需要使用 ThemeExtension 来进行扩展
5. 主题设置能够通过外部配置改变，如提供一个主题配置类，然后切换主题即使用该类的实例化对象的数据覆盖主题内容
6. 所有可点击内容，默认支持水波纹效果，包括卡片，如果传递了点击事件就加，没传触发事件就不用水波纹效果
7. 主题能支持进行现场设计（就如同web原型设计里面的全局运行时悬浮调色盘）和导出对应的json，导出的json要带版本号
8. 所有主题相关都不允许硬编码，必须从主题读
9. 扩展主题/组件命名规则：所有的扩展主题/组件命名均以C开头（指代ClipShare)
10. 代码规范：优先复用，不允许写重复冗余代码，不允许将很多类写到同一个文件内（除非是十分强相关的派生类），代码结构职责分明
11. 注释规范：统一英文，不允许出现解释性/无用废话注释，所有注释必须以最简洁的语言进行描述，注释必须干净整洁不拖沓

## 扩展主题

Web 原型的 CSS 变量体系与 Flutter 的 Material Theme 并不是一一对应的。Flutter 的 `ThemeData` 主要覆盖 Material Design 规范内的颜色、字体等，而自定义的 CSS 变量（如品牌色、特殊圆角、阴影、间距）很可能没有现成的槽位。

**不要试图把所有 CSS 变量硬塞进 `ThemeData` 的标准字段，而是用 `ThemeExtension` 建立一套与 CSS 变量同构的强类型主题层，让 Flutter 主题“包裹”你的设计系统，而不是反过来扭曲它。**

再写扩展主题前必须先调研和检查 `ThemeData` 字段避免因版本更新导致字段废弃/新增而不知。=

### 总体策略：用 ThemeExtension 承载你的 CSS 变量

`ThemeExtension` 是 Flutter 官方提供的扩展机制，允许你在 `ThemeData` 中注入任意自定义的主题数据，并且完整支持亮暗切换、动画过渡（`lerp`）和类型安全访问。可以把它理解为“Flutter 主题系统里的自定义 token 容器”。

具体做法：

1. **按语义分组定义扩展类**。不要把所有变量塞进一个类。比如 `AppColors` 放品牌色和语义色（success/warning/info），`AppRadii` 放圆角尺度，`AppShadows` 放阴影，`AppSpacings` 放间距。
2. **每个扩展类继承 `ThemeExtension<T>`**，必须实现 `copyWith` 和 `lerp`。`lerp` 是主题切换动画流畅的关键，Flutter 会在主题变化时调用它来插值。
3. **在 `ThemeData` 的 `extensions` 列表中注册**亮色和暗色两套实例。
4. **在 Widget 中通过 `Theme.of(context).extension<AppColors>()!` 读取**，**更建议** 写一个 `BuildContext` 扩展方法让调用更简洁。

### 关键落地步骤

**第一步：把 CSS 变量分类映射**

先梳理原型里的 CSS 变量，分成两类：

- **能映射到 `ColorScheme` 的**：如果某个变量承担的角色与 Material 语义重合（如背景、表面、主色、错误色），优先填入 `ColorScheme`。这样 Material 组件（按钮、AppBar 等）会自动使用它们，减少额外适配工作。`flutter_tweakcn_generator` 这类工具就是按这个思路映射的：`--background` → `surface`，`--primary` → `primary`，`--border` → `outline`。
- **无法映射的**：品牌辅助色、特殊语义色（success/warning/info）、非标准圆角、自定义阴影、间距尺度等，全部放入 `ThemeExtension`。

**第二步：用代码生成减少手工维护**

如果 CSS 变量数量较多，手写 Dart 类容易与原型脱节。可以考虑：

- 使用现成工具 `flutter_tweakcn_generator`，它能把 tweakcn 格式的 CSS 直接转成 Flutter 的 `ThemeData` + `ThemeExtension` 类，支持 hex/rgb/hsl/oklch 颜色格式，自动拆分亮暗模式。
- 如果变量命名比较特殊，参考腾讯 TDesign 的做法：用纯 Dart 的 `css2token` 转换链路，把 CSS 解析与 Flutter 运行时解耦，转换失败时明确报错而非静默生成默认值。

**第三步：组件消费时必须坚持“从主题读，不硬编码”**

所有自定义 Widget 的样式参数都从 `ThemeExtension` 取，不在 Widget 内部写死颜色或尺寸。可以写一个扩展方法简化调用：

```dart
extension ThemeX on BuildContext {
  AppColors get appColors => Theme.of(this).extension<AppColors>()!;
  AppRadii get appRadii => Theme.of(this).extension<AppRadii>()!;
}
```

然后组件里写 `context.appColors.brandAccent` 或 `context.appRadii.card`。

### 需要留意的坑

**不要用 `CustomPainter` 去“模拟”主题系统**，那是用于绘制不规则图形、渐变背景、自定义动画的，与主题 token 管理是两个维度的问题。CSS 变量本质是设计 token，应该用 `ThemeExtension` 管理，而不是靠画布绘制来绕过主题体系。

**亮暗模式要成对定义**。每个 `ThemeExtension` 类都提供 `light` 和 `dark` 两个静态实例，在 `MaterialApp` 的 `theme` 和 `darkTheme` 中分别注册。如果某个变量在暗色下不变，就在两个实例里给相同的值，保持一致性。

**给扩展类留好 fallback**。如果某个页面或组件在缺少扩展时不应崩溃，读取时用 `??` 提供默认值；但如果 App 全局注册了扩展，用 `!` 断言更安全，能尽早发现配置遗漏。

### 一个最小示例结构

```
lib/theme/
  app_colors.dart      // class AppColors extends ThemeExtension<AppColors>
  app_radii.dart       // class AppRadii extends ThemeExtension<AppRadii>
  app_shadows.dart     // class AppShadows extends ThemeExtension<AppShadows>
  app_theme.dart       // 组装 ThemeData，注册 extensions
```

`AppColors` 里除了标准 `ColorScheme` 覆盖不到的色，也可以保留一份对 `ColorScheme` 的引用，方便需要 Material 语义色时直接取。

这样设计之后，你的 Web CSS 变量就变成了一套 Flutter 原生的、类型安全的、支持亮暗切换动画的设计系统底座，后续无论是维护还是扩展组件，都不会再受限于 `ThemeData` 的标准字段了。

