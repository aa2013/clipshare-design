// gen-icons.mjs — 由 _tmp_icons/ 下的原始 SVG 生成 ui/assets/icons.js 雪碧图与 ui/assets/brand-colors.css
// 用法: node ui/_audit/tools/gen-icons.mjs <输入目录> <输出icons.js> <输出brand-colors.css>
// 产物自动生成，勿手改；重新生成前先跑 _audit/tools/fetch-icons.sh 补齐源文件。
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [inputDir, outJs, outBrandCss] = process.argv.slice(2);
if (!inputDir || !outJs || !outBrandCss) {
  console.error('用法: node gen-icons.mjs <输入目录> <输出icons.js> <输出brand-colors.css>');
  process.exit(1);
}

// simple-icons 官方品牌色（v11/v9 各版本混用，色值以各家品牌规范为准）
const BRAND_COLORS = {
  windows: '#0078D6',
  apple: '#000000',
  linux: '#FCC624',
  android: '#3DDC84',
  wechat: '#07C160',
  qq: '#EB1923',
  telegram: '#26A5E4',
  chrome: '#4285F4',
  visualstudiocode: '#007ACC',
  notion: '#000000',
  figma: '#F24E1E',
  slack: '#4A154B',
  discord: '#5865F2',
  github: '#181717',
  bilibili: '#00A1D6',
  youtube: '#FF0000',
  spotify: '#1DB954',
  x: '#000000',
};
// 纯黑品牌标在暗色主题下不可见，统一换浅色
const DARK_OVERRIDE = new Set(['apple', 'notion', 'github', 'x']);

function parseSvg(file) {
  const raw = readFileSync(file, 'utf8');
  const viewBox = /viewBox="([^"]+)"/.exec(raw)?.[1] || '0 0 24 24';
  const inner = raw.slice(raw.indexOf('>') + 1, raw.lastIndexOf('</svg>'));
  // 去掉源文件里的 fill 写死色，统一走 currentColor
  const body = inner.replace(/\sfill="[^"]*"/g, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  return { viewBox, body };
}

const symbols = [];
const msNames = [];
const siNames = [];

for (const f of readdirSync(join(inputDir, 'ms')).sort()) {
  const name = f.replace(/\.svg$/, '');
  const { viewBox, body } = parseSvg(join(inputDir, 'ms', f));
  symbols.push(`<symbol id="i-${name}" viewBox="${viewBox}">${body}</symbol>`);
  msNames.push(name);
}
for (const f of readdirSync(join(inputDir, 'si')).sort()) {
  const name = f.replace(/\.svg$/, '');
  const { viewBox, body } = parseSvg(join(inputDir, 'si', f));
  symbols.push(`<symbol id="b-${name}" viewBox="${viewBox}">${body}</symbol>`);
  siNames.push(name);
}

const js = `/* eslint-disable */
/* =========================================================
   ClipShare · 图标雪碧图（自动生成，勿手改）
   来源: @material-symbols/svg-400@0.48.3 (Apache-2.0, 前缀 i-)
        + simple-icons@13/11/9 (CC0, 前缀 b-)
   重新生成: node ui/_audit/tools/gen-icons.mjs _tmp_icons ui/assets/icons.js ui/assets/brand-colors.css
   Material ${msNames.length} 个 / 品牌 ${siNames.length} 个
   ========================================================= */
(function () {
  'use strict';
  var SPRITE = '${symbols.join('')}';
  function inject() {
    if (document.getElementById('cs-icon-sprite')) return;
    var host = document.createElement('div');
    host.id = 'cs-icon-sprite';
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + SPRITE + '</svg>';
    document.body.appendChild(host);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();
  /* 便捷构造: __icon('content_copy') / __icon('b-wechat', 'bc-wechat') */
  window.__icon = function (name, cls) {
    return '<svg class="icon ' + (cls || '') + '" aria-hidden="true" focusable="false"><use href="#' + name + '"></use></svg>';
  };
})();
`;

const brandLines = Object.entries(BRAND_COLORS)
  .filter(([name]) => siNames.includes(name))
  .map(([name, hex]) => `  .bc-${name} { color: ${hex}; }`);
const darkLines = Object.entries(BRAND_COLORS)
  .filter(([name]) => siNames.includes(name) && DARK_OVERRIDE.has(name))
  .map(([name]) => `  .bc-${name} { color: var(--ink); }`);

const css = `/* =========================================================
   ClipShare · simple-icons 品牌色（自动生成，勿手改）
   颜色只在 3:1 以上的图形元素上使用；文字一律走语义色 token。
   ========================================================= */
:root {
${brandLines.join('\n')}
}
html.theme-dark {
${darkLines.join('\n')}
}
`;

writeFileSync(outJs, js);
writeFileSync(outBrandCss, css);
console.log(`OK: ${msNames.length} material + ${siNames.length} brand symbols`);
console.log('material:', msNames.join(' '));
console.log('brand:', siNames.join(' '));
