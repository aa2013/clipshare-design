/* =========================================================
   ClipShare · data.js — 全站共用演示数据（虚构，写死）
   所有页面引用同一份，保证人名/设备/标签跨页一致。
   图片为 CSS 渐变占位（demo 内容，不受 UI 色 token 约束）。
   ========================================================= */
(function () {
  'use strict';

  /* 平台 → simple_icons 品牌图标 */
  var PLATFORM_ICON = {
    windows: 'b-windows', mac: 'b-apple', linux: 'b-linux',
    android: 'b-android', ios: 'b-apple'
  };

  var DEVICES = [
    { id: 'mac',     name: 'Kite 的 MacBook', platform: 'mac',     platformName: 'macOS 15',      online: true,  protocol: '中转',   ip: '192.168.1.12' },
    { id: 'win',     name: '工作台主机',       platform: 'windows', platformName: 'Windows 11',    online: true,  protocol: 'WebDAV', ip: '192.168.1.20' },
    { id: 'pixel',   name: 'Pixel 9',          platform: 'android', platformName: 'Android 15',    online: true,  protocol: '中转',   ip: '192.168.1.33' },
    { id: 'ipad',    name: 'iPad Air',         platform: 'ios',     platformName: 'iPadOS 18',     online: false, protocol: '中转',   ip: '192.168.1.41' },
    { id: 'nas',     name: '家用 NAS',         platform: 'linux',   platformName: 'Debian 12',     online: false, protocol: 'S3',     ip: '192.168.1.2' }
  ];

  /* 来源 App（app-ico 用 simple_icons，字母牌用 letter 字段） */
  var APPS = [
    { id: 'wechat',  name: '微信',     icon: 'b-wechat',  color: 'bc-wechat' },
    { id: 'qq',      name: 'QQ',       icon: 'b-qq',      color: 'bc-qq' },
    { id: 'tg',      name: 'Telegram', icon: 'b-telegram', color: 'bc-telegram' },
    { id: 'chrome',  name: 'Chrome',   icon: 'b-chrome',  color: 'bc-chrome' },
    { id: 'vscode',  name: 'VS Code',  icon: 'b-visualstudiocode', color: 'bc-visualstudiocode' },
    { id: 'bili',    name: '哔哩哔哩', icon: 'b-bilibili', color: 'bc-bilibili' },
    { id: 'github',  name: 'GitHub',   icon: 'b-github',  color: 'bc-github' },
    { id: 'notion',  name: 'Notion',   icon: 'b-notion',  color: 'bc-notion' },
    { id: 'memo',    name: '备忘录',   letter: '备', pkg: 'com.apple.notes' },
    { id: 'music',   name: '云音乐',   letter: '云', pkg: 'com.netease.cloudmusic' }
  ];

  var TAGS = ['链接', '工作', '验证码', '图片', '代码', '收藏', '临时', '账号', '文档'];

  /* 历史记录（覆盖全部卡片形态） */
  var HISTORY = [
    { id: 'h1', type: 'text', app: 'wechat', device: 'pixel',   tags: ['工作', '链接'], time: '3 分钟前',  sync: true,  pinned: true,
      extracted: '会议纪要：下周三 14:00 评审新版本，会议室 A + 线上同步', raw: '【项目群】会议纪要：下周三 14:00 评审新版本，会议室 A + 线上同步，请提前准备材料 https://meet.example.com/room/abc123', sizeLabel: '42 字' },
    { id: 'h2', type: 'text', app: 'chrome', device: 'mac',     tags: ['链接'],        time: '12 分钟前', sync: true,  pinned: false,
      extracted: 'https://clipshare.coclyun.top/zh-CN/docs/quick-start', raw: '【快速开始 - ClipShare 文档】https://clipshare.coclyun.top/zh-CN/docs/quick-start', sizeLabel: '1 条链接' },
    { id: 'h3', type: 'sms',  app: 'memo',   device: 'pixel',   tags: ['验证码'],      time: '26 分钟前', sync: false, pinned: false,
      extracted: '验证码 482913，请在 5 分钟内完成验证。', raw: '【某某银行】您正在登录网银，验证码 482913，请在 5 分钟内完成验证，切勿泄露给他人。', sizeLabel: '18 字' },
    { id: 'h4', type: 'image', app: 'qq',    device: 'win',     tags: ['图片'],        time: '1 小时前',  sync: true,  pinned: false,
      fileName: 'Screenshot_20261110_1534.png', sizeLabel: '1.2 MB', imgIdx: 0 },
    { id: 'h5', type: 'file', app: 'vscode', device: 'win',     tags: ['代码'],        time: '2 小时前',  sync: true,  pinned: false,
      fileName: 'clipboard_service-0.9.2-x64.exe', sizeLabel: '24.6 MB', fileIcon: 'folder_zip' },
    { id: 'h6', type: 'text', app: 'tg',     device: 'mac',     tags: ['临时'],        time: '3 小时前',  sync: true,  pinned: false,
      extracted: 'ssh -p 2200 dev@build.internal.example.com', raw: 'ssh -p 2200 dev@build.internal.example.com', sizeLabel: '7 字' },
    { id: 'h7', type: 'file', app: 'github', device: 'mac',     tags: ['文档'],        time: '昨天 18:22', sync: true,  pinned: false,
      fileName: 'clipshare-design-spec-v3.pdf', sizeLabel: '3.8 MB', fileIcon: 'picture_as_pdf' },
    { id: 'h8', type: 'image', app: 'bili',  device: 'pixel',   tags: ['图片', '收藏'], time: '昨天 15:40', sync: false, pinned: true,
      fileName: 'wallpaper-mountain.jpg', sizeLabel: '860 KB', imgIdx: 1 },
    { id: 'h9', type: 'text', app: 'notion', device: 'mac',     tags: ['工作'],        time: '昨天 11:05', sync: true,  pinned: false,
      extracted: 'OKR 草稿：Q4 完成中转服务器灰度 → 全量', raw: '【OKR 草稿 v2】Q4 完成中转服务器灰度 → 全量上线；通知转发覆盖 8 个高频 App；正则规则市场上线 20 条预置', sizeLabel: '58 字' },
    { id: 'h10', type: 'text', app: 'music', device: 'pixel',   tags: [],              time: '2026-11-08 22:41:17', sync: true, pinned: false,
      extracted: '《晚风信笺》—— 落日飞车', raw: '分享单曲：晚风信笺 - 落日飞车 https://music.example.com/song/88231', sizeLabel: '16 字' }
  ];

  /* 图片瀑布流（渐变占位：g = 渐变端点色对，ar = 宽高比） */
  var IMAGES = [
    { id: 'im1', name: 'Screenshot_20261110_1534.png', path: '/storage/emulated/0/Pictures/Screenshots', time: '1 小时前',  size: '1.2 MB', ar: 1.25, g: ['#8EC5FC', '#E0C3FC'] },
    { id: 'im2', name: 'wallpaper-mountain.jpg',       path: '/Users/kite/Pictures/Wallpapers',          time: '昨天 15:40', size: '860 KB', ar: 0.75, g: ['#A8EDEA', '#FED6E3'] },
    { id: 'im3', name: 'IMG_20261107_0912.jpg',        path: '/storage/emulated/0/DCIM/Camera',          time: '昨天 09:12', size: '2.4 MB', ar: 1.5,  g: ['#FBC2EB', '#A6C1EE'] },
    { id: 'im4', name: '设计稿-首页-v6.png',           path: '/Users/kite/Design/ClipShare',             time: '昨天 08:30', size: '3.1 MB', ar: 0.8,  g: ['#FDCBF1', '#E2D1C3'] },
    { id: 'im5', name: 'qrcode-apk.png',               path: '/Users/kite/Downloads',                    time: '11-08 20:15', size: '12 KB',  ar: 1,    g: ['#D4FC79', '#96E6A1'] },
    { id: 'im6', name: 'cat-001.jpg',                  path: '/storage/emulated/0/Pictures/Save',        time: '11-08 17:02', size: '640 KB', ar: 1.25, g: ['#FFDEE9', '#B5FFFC'] },
    { id: 'im7', name: 'whiteboard-standup.png',       path: '/Users/kite/Documents/Meetings',            time: '11-07 10:20', size: '1.8 MB', ar: 0.75, g: ['#C2E9FB', '#A1C4FD'] },
    { id: 'im8', name: 'icon-export@2x.png',           path: '/Users/kite/Design/Icons',                  time: '11-07 09:44', size: '96 KB',  ar: 1,    g: ['#F6D365', '#FDA085'] }
  ];

  /* 规则 */
  var RULES = [
    { id: 'r1', name: '提取链接并打标签', source: 'chrome',  enabled: true,  trigger: '复制后', mode: '默认',
      pattern: '(https?://[^\\s]+)', extract: '', script: '', actions: ['添加标签「链接」'] },
    { id: 'r2', name: '验证码自动转存',   source: '',        enabled: true,  trigger: '新短信', mode: '白名单',
      pattern: '验证码[:：]\\s*(\\d{4,6})', extract: '\\d{4,6}', script: '', actions: ['添加标签「验证码」', '终止后续规则'] },
    { id: 'r3', name: '工作群消息脱敏',   source: 'wechat',  enabled: false, trigger: '复制后', mode: '黑名单',
      pattern: '', extract: '', script: '-- 预置模板：手机号打码\nreturn text:gsub("1[3-9]%d%d%d%d%d%d%d%d%d", "1**********")', actions: ['阻止同步'] },
    { id: 'r4', name: '截图自动收藏',     source: '',        enabled: true,  trigger: '复制后', mode: '默认',
      pattern: '', extract: '', script: '', actions: ['添加标签「图片」'] },
    { id: 'r5', name: '通知→桌面提醒',    source: 'qq',      enabled: true,  trigger: '新通知', mode: '默认',
      pattern: '@我|提到', extract: '', script: '', actions: ['终止后续规则'] }
  ];

  /* 文件传输（三块共用结构） */
  var TRANSFERS = {
    receiving: [
      { name: '季度汇报.pptx', size: '18.4 MB', p: 62, eta: '剩余 9s', from: 'Kite 的 MacBook' },
      { name: '素材包-图标.zip', size: '64.1 MB', p: 14, eta: '剩余 48s', from: '工作台主机' }
    ],
    sending: [
      { name: 'clipshare-0.9.2.apk', size: '24.6 MB', p: 38, eta: '剩余 21s', to: 'Pixel 9' },
      { name: '照片导入/', size: '156 MB', p: 0, eta: '等待中', to: 'iPad Air', folder: [
        { name: 'IMG_001.jpg', size: '3.2 MB', p: 100, eta: '已完成' },
        { name: 'IMG_002.jpg', size: '2.8 MB', p: 100, eta: '已完成' },
        { name: 'IMG_003.jpg', size: '4.1 MB', p: 47, eta: '剩余 3s' },
        { name: 'IMG_004.jpg', size: '3.6 MB', p: 0, eta: '排队中' }
      ] }
    ],
    history: [
      { name: '设计规范-v3.pdf', size: '3.8 MB', state: '已接收', dir: 'Kite 的 MacBook → 本机', time: '昨天 18:22' },
      { name: '演示视频.mp4', size: '128 MB', state: '已发送', dir: '本机 → Pixel 9', time: '昨天 14:10' },
      { name: '数据库备份.db', size: '42.0 MB', state: '失败', dir: '本机 → 家用 NAS', time: '11-08 09:31' }
    ]
  };

  window.CS_DATA = {
    PLATFORM_ICON: PLATFORM_ICON,
    DEVICES: DEVICES,
    APPS: APPS,
    TAGS: TAGS,
    HISTORY: HISTORY,
    IMAGES: IMAGES,
    RULES: RULES,
    TRANSFERS: TRANSFERS,
    app: function (id) { return this.APPS.filter(function (a) { return a.id === id; })[0]; },
    device: function (id) { return this.DEVICES.filter(function (d) { return d.id === id; })[0]; }
  };
})();
