// gen-icons-ts.cjs — 由 ui/assets/icons.js 生成 Vue 工程用的 ui/app/src/assets/icons.ts
// 用法: node ui/_audit/tools/gen-icons-ts.cjs（在仓库根执行）
const fs = require('node:fs');
const path = require('node:path');

const root = process.cwd();
const srcPath = path.join(root, 'ui', 'assets', 'icons.js');
const outPath = path.join(root, 'ui', 'app', 'src', 'assets', 'icons.ts');

const src = fs.readFileSync(srcPath, 'utf8');
const m = /var SPRITE = '(.*)';/.exec(src);
if (!m) {
  console.error('SPRITE not found in icons.js');
  process.exit(1);
}
const symbolCount = (m[1].match(/<symbol/g) || []).length;

const ts = `/* 自动生成：勿手改。源: ui/assets/icons.js（gen-icons.mjs 产物，${symbolCount} 个 symbol）
   Material Symbols(Apache-2.0, 前缀 i-) + simple-icons(CC0, 前缀 b-) */
const SPRITE = '${m[1]}';

export function injectIcons(): void {
  if (document.getElementById('cs-icon-sprite')) return;
  const host = document.createElement('div');
  host.id = 'cs-icon-sprite';
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg">' + SPRITE + '</svg>';
  document.body.appendChild(host);
}

/** 便捷构造字符串图标（少数拼接 HTML 的场景）；模板内建议直接写 <svg><use/></svg> */
export function icon(name: string, cls = ''): string {
  return \`<svg class="icon \${cls}" aria-hidden="true" focusable="false"><use href="#\${name}"></use></svg>\`;
}
`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, ts);
console.log('icons.ts written, sprite length:', m[1].length, ', symbols:', symbolCount);
