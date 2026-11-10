# add-ds-i18n.py — 向两份 locale 注入 ds.*（设计系统页 01–07 节文案），幂等（整体覆盖 ds 键）
import json, io, collections, os

HERE = os.path.dirname(os.path.abspath(__file__))
LOCALES = os.path.normpath(os.path.join(HERE, '..', '..', 'app', 'src', 'i18n', 'locales'))

zh = {
  "hero": {
    "h2": "复制一次，处处粘贴",
    "desc": "ClipShare 的整套视觉取值都来自这一份 tokens.css：品牌色与官网同源，亮暗两套主题一一对应，大屏 1000×600、小屏 470×800 两个客户端容器共用同一组变量。本页所有色块、文字、卡片都直接引用 token 渲染——右上角切换明暗即可同时验证两套取值。"
  },
  "stat": {
    "s1": "主蓝", "s1b": "文字档 #4262B8 · 填充档 #4E71C6 · 浅底 #DCEAF5（用户调色）",
    "s2": "品牌渐变", "s2b": "#4FA8E8 → #8B7FF0",
    "s3": "卡片", "s3b": "无描边 · 底色分隔 · 内边距",
    "s4": "按钮", "s4b": "文本式 · 圆角 8 · 水波纹",
    "s5": "字号阶梯", "s5b": "12 – 34px / 7 档",
    "s6": "微交互", "s6b": "150–200ms · 转场 250–350ms",
    "s7": "文字对比度", "s7b": "预算全部 ≥ 4.5:1"
  },
  "sec": {
    "color": "色彩", "type": "字体", "radius": "圆角与间距",
    "shadow": "浮层阴影", "motion": "动效与交互", "glass": "毛玻璃", "icons": "图标"
  },
  "note": {
    "color": "语义分组而非装饰色板：每个颜色只出现在它的语义位置。卡片不描边——白卡压在灰底上、输入用灰填色、色样放在灰轨道上，全靠底色差分隔。对比度读数按 WCAG 相对亮度公式实时计算，随明暗切换同步刷新。",
    "type": "拉丁与数字用 Inter 可变字体（本地 woff2），中文回退系统栈（微软雅黑 UI / 苹方）。七档阶梯、12px 地板，等宽字体用于路径、包名、代码与数值；行间靠间距区隔，不画分隔线。",
    "radius": "design.md 规定卡片、菜单、弹窗等一律 8px；本系统只有 6 / 8 / 12 / 全圆四档，12 仅用于窗口外框。间距为 4 的倍数——无描边后，内边距就是卡片的呼吸感来源。",
    "shadow": "卡片一律扁平：无阴影、无描边，靠底色差与内边距分隔。阴影只出现在真正悬浮于内容之上的层——右键菜单、toast、弹窗、抽屉，以及窗口容器本身。",
    "motion": "所有交互都有反馈：按钮全站为文本按钮（透明底+语义色文字，圆角 8px），按下统一触发水波纹；微交互 150–200ms、转场 250–350ms，缓动统一 cubic-bezier(.2,.8,.2,1)，回弹只用于选中/勾选。下方演示可直接操作（鼠标/键盘按下都有水波纹），系统开启「减少动态效果」时全部退化为瞬时。",
    "glass": "克制使用：毛玻璃只出现在导航栏、菜单、悬浮操作条、toast；弹窗与抽屉为实色面板 + 背景模糊遮罩（黑 10%，抽屉 σ10 / 弹窗 σ5，对齐真实 App 的 BackdropFilter 实现）。",
    "icons": "Material Symbols（Outlined，本地化 SVG 雪碧图，前缀 i-）承担功能图标；simple_icons 承担来源 App 与平台品牌标（前缀 b-，按品牌色着色，纯黑标在暗色下自动换浅）。"
  },
  "color": {
    "g1": "表面", "g1s": "页面的四层底",
    "g2": "文字", "g2s": "以 surface 为底实测对比度",
    "g3": "品牌", "g3s": "官网同源：文字档深蓝 / 填充档亮蓝 / 蓝紫渐变 / 天蓝点缀",
    "g4": "状态", "g4s": "文字色直接压在对应 soft 底上",
    "g5": "分隔线", "g5s": "只用于菜单分组、表头下缘等内部细节（色样以深底衬托）",
    "sample": "文字 Aa 汉字 012", "fillLabel": "实心按钮文字", "brandSample": "链接与强调", "softSample": "选中的 chip",
    "successSample": "已同步 · 在线", "warningSample": "未同步 · 重试中", "dangerSample": "删除 · 失败", "infoSample": "提示 · 说明",
    "uBg": "窗口内应用底", "uSurface": "卡片 / 浮层底", "uSurface2": "输入框 / 侧栏 / 色样轨道", "uSurface3": "hover 填充 / 分隔强调",
    "uInk": "主文字", "uInk2": "次级文字", "uMuted": "辅助文字（bg / surface-2 上同样 ≥4.5）", "uFaint": "仅禁用态，不承担可读性",
    "uBrandFill": "实心按钮、选中态填充", "uBrand": "链接 / 图标 / 强调文字", "uBrandSoft": "选中底 / 品牌淡底",
    "uGrad": "logo / 索引叙事 / 大标题", "uBrand2": "官网天蓝，仅装饰不作文字",
    "uSuccess": "成功 / 在线 / 已同步", "uWarning": "未同步 / 进行中提醒", "uDanger": "删除 / 传输失败", "uInfo": "中性提示",
    "uLine": "菜单分组线 / 表头下缘", "uLine2": "强调分隔（悬停态）"
  },
  "type": {
    "caption": "同步状态：等待设备上线后自动补发 · 密钥已于 11-08 轮换"
  },
  "radius": {
    "rSm": "徽标 / 色样 / 输入内块", "r": "卡片 / 菜单 / 弹窗 / 按钮", "rLg": "客户端窗口外框", "rFull": "胶囊 / 头像"
  },
  "shadow": {
    "pop": "右键菜单 / toast", "overlay": "弹窗 / 抽屉", "window": "客户端窗口容器"
  },
  "motion": {
    "micro": "微交互", "transition": "转场",
    "chipOff": "未选中 · 点击", "chipOn": "已选中 · 200ms 回弹",
    "trigger": "触发面板滑入 · 300ms", "pane": "抽屉 / 分词层以此节奏浮现",
    "thToken": "令牌", "thValue": "取值", "thUse": "适用",
    "switchAsync": "开关异步进度", "indeterminate": "不确定",
    "pBtn": "按钮", "pBtnV": "文本式 · 全站统一",
    "r1": "按钮 hover/按下、图标显隐、链接变色",
    "r2": "chip 选中、toast 进出",
    "r3": "图片预览信息显隐、主题切换、输入框聚焦（描边生长 0→1.5px）、开关（圆钮位移+轨道变色）",
    "r4": "遮罩淡入（黑10%+模糊渐入）/ 抽屉滑入（8px 内缩实色面板）/ 弹窗纯淡入——曲线 Curves.easeInOut 对齐 App；App 内为 200ms，用户调至 300ms",
    "r5": "抽屉滑入（可展开至 80% 宽）、分词层浮现、进度条扩增",
    "r6": "分段控件/页签指示器滑动（活动块从旧激活项滑到新激活项）",
    "r7": "页面级切换、空态平台图标轮播切换（间隔 2.4s）",
    "r8": "全站标准缓动",
    "r9": "仅选中/勾选的回弹反馈",
    "r10": "圆钮内 Material 头尾追逐弧（旋转 1.33s + 弧长伸缩同周期：先伸长后收缩，首尾相接无缝循环），环随圆钮位移；操作完成/失败后 250ms 收尾（演示 5s）；期间锁定点击",
    "r11": "水波纹：所有可点击元素的按下反馈——按钮/FAB/开关/chip/菜单项/列表行/页签/分段/导航项，从点击点扩散至最远角，当前色"
  },
  "glass": {
    "title": "重新同步这条记录？",
    "body": "将向 3 台在线设备重新推送此剪贴板内容，已有内容不会被覆盖。"
  },
  "icons": {
    "ph": "搜索 Material 图标名，如 copy / pin / sync"
  }
}

en = {
  "hero": {
    "h2": "Copy once, paste everywhere",
    "desc": "Every visual value in ClipShare comes from this single tokens.css: brand colors shared with the official site, paired light/dark themes, and one variable set for both the 1000×600 desktop and 470×800 mobile client containers. Every swatch, text and card on this page renders straight from tokens — toggle the theme to verify both sets at once."
  },
  "stat": {
    "s1": "Primary blue", "s1b": "text #4262B8 · fill #4E71C6 · soft #DCEAF5 (user tuned)",
    "s2": "Brand gradient", "s2b": "#4FA8E8 → #8B7FF0",
    "s3": "Cards", "s3b": "no border · bg separation · padding",
    "s4": "Buttons", "s4b": "text-style · radius 8 · ripple",
    "s5": "Type scale", "s5b": "12 – 34px / 7 steps",
    "s6": "Micro", "s6b": "150–200ms · transitions 250–350ms",
    "s7": "Text contrast", "s7b": "budget all ≥ 4.5:1"
  },
  "sec": {
    "color": "Color", "type": "Type", "radius": "Radius & spacing",
    "shadow": "Overlay shadows", "motion": "Motion & interaction", "glass": "Glassmorphism", "icons": "Icons"
  },
  "note": {
    "color": "Semantic groups, not a decorative palette: each color only appears in its semantic position. Cards have no border — white cards sit on gray bg, inputs use gray fill, swatches sit on gray tracks; separation comes from bg differences alone. Contrast readouts are computed live (WCAG relative luminance) and refresh with the theme.",
    "type": "Latin & digits use the Inter variable font (local woff2); Chinese falls back to the system stack (Microsoft YaHei UI / PingFang). Seven steps, 12px floor; the mono face covers paths, packages, code and numerals. Rows are separated by spacing, never rules.",
    "radius": "design.md mandates 8px for cards, menus and dialogs; the system has only 6 / 8 / 12 / full, with 12 reserved for the client window frame. Spacing is multiples of 4 — with no borders, padding is what lets cards breathe.",
    "shadow": "Cards stay flat: no shadow, no border, separated by bg differences and padding. Shadows only appear on layers that truly float above content — context menus, toasts, dialogs, drawers, and the window container itself.",
    "motion": "Every interaction answers back: buttons are text-style site-wide (transparent bg + semantic text color, radius 8) with a unified ripple on press; micro 150–200ms, transitions 250–350ms, easing unified to cubic-bezier(.2,.8,.2,1), spring only for selection. Demos below are live (mouse and keyboard both ripple); with reduced motion everything becomes instant.",
    "glass": "Used sparingly: glass only on the nav bar, menus, floating bars and toasts; dialogs and drawers are solid panels + blurred scrims (black 10%, drawer σ10 / dialog σ5, matching the app's BackdropFilter).",
    "icons": "Material Symbols (Outlined, localized SVG sprite, prefix i-) carry functional icons; simple_icons carry source-app and platform brand marks (prefix b-, tinted in brand colors, black marks auto-lighten in dark mode)."
  },
  "color": {
    "g1": "Surfaces", "g1s": "the four base layers",
    "g2": "Text", "g2s": "contrast measured on surface",
    "g3": "Brand", "g3s": "from the official site: deep text tone / bright fill tone / blue-violet gradient / sky accent",
    "g4": "Status", "g4s": "text color pressed onto its matching soft bg",
    "g5": "Dividers", "g5s": "only for menu groups, table headers and inner details (swatch shown on dark backing)",
    "sample": "Text Aa 字 012", "fillLabel": "Filled button text", "brandSample": "Links & emphasis", "softSample": "Selected chip",
    "successSample": "Synced · Online", "warningSample": "Unsynced · Retrying", "dangerSample": "Delete · Failed", "infoSample": "Hint · Note",
    "uBg": "app background inside window", "uSurface": "cards / overlay base", "uSurface2": "inputs / sidebar / swatch track", "uSurface3": "hover fill / strong separation",
    "uInk": "primary text", "uInk2": "secondary text", "uMuted": "tertiary text (also ≥4.5 on bg / surface-2)", "uFaint": "disabled only, not for reading",
    "uBrandFill": "filled buttons, selected fill", "uBrand": "links / icons / emphasis", "uBrandSoft": "selected bg / soft brand",
    "uGrad": "logo / index hero / display titles", "uBrand2": "official sky blue, decorative only",
    "uSuccess": "success / online / synced", "uWarning": "unsynced / in-progress", "uDanger": "delete / transfer failed", "uInfo": "neutral hint",
    "uLine": "menu group dividers / header underline", "uLine2": "strong divider (hover state)"
  },
  "type": {
    "caption": "Sync: queued until the device comes online · keys rotated 11-08"
  },
  "radius": {
    "rSm": "badges / swatches / input blocks", "r": "cards / menus / dialogs / buttons", "rLg": "client window frame", "rFull": "pills / avatars"
  },
  "shadow": {
    "pop": "context menu / toast", "overlay": "dialog / drawer", "window": "client window container"
  },
  "motion": {
    "micro": "Micro", "transition": "Transitions",
    "chipOff": "Unselected · click", "chipOn": "Selected · 200ms spring",
    "trigger": "Trigger panel slide · 300ms", "pane": "Drawers / segmentation rise at this pace",
    "thToken": "Token", "thValue": "Value", "thUse": "Applies to",
    "switchAsync": "Switch async progress", "indeterminate": "Indeterminate",
    "pBtn": "Button", "pBtnV": "text-style · site-wide",
    "r1": "button hover/press, icon fade, link color",
    "r2": "chip selection, toast in/out",
    "r3": "preview info fade, theme switch, input focus (ring grows 0→1.5px), switch (knob slide + track color)",
    "r4": "scrim fade (black 10% + blur) / drawer slide (solid panel inset 8px) / dialog pure fade — curve Curves.easeInOut aligned with the app; 200ms in-app, tuned to 300ms",
    "r5": "drawer slide (expandable to 80% width), segmentation layer, progress bar growth",
    "r6": "segmented/tabs indicator slide (thumb travels from old active item to the new one)",
    "r7": "page-level switches, empty-state platform carousel (2.4s interval)",
    "r8": "site-wide standard easing",
    "r9": "spring feedback for selection only",
    "r10": "Material head-to-tail chase arc inside the knob (1.33s rotation + dash grow/shrink in the same cycle, seamless loop), arc follows the knob; 250ms settle on completion/failure (5s demo); input locked while running",
    "r11": "ripple: press feedback for every clickable element — buttons/FAB/switch/chip/menu items/rows/tabs/segments/nav items, spreads from the press point to the farthest corner, current color"
  },
  "glass": {
    "title": "Re-sync this entry?",
    "body": "Pushes this clipboard content to 3 online devices again; existing content will not be overwritten."
  },
  "icons": {
    "ph": "Search Material icon names, e.g. copy / pin / sync"
  }
}

for fname, ds in [('zh-CN.json', zh), ('en-US.json', en)]:
    path = os.path.join(LOCALES, fname)
    with io.open(path, encoding='utf-8') as fp:
        data = json.load(fp, object_pairs_hook=collections.OrderedDict)
    data['ds'] = ds
    with io.open(path, 'w', encoding='utf-8', newline='\n') as fp:
        json.dump(data, fp, ensure_ascii=False, indent=2)
        fp.write('\n')
    print('ds section added to', fname)
